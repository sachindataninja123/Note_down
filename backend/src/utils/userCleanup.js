import { v2 as cloudinary } from "cloudinary";
import Task from "../models/task.model.js";
import Note from "../models/note.model.js";
import Workspace from "../models/workspace.model.js";
import Category from "../models/category.model.js";
import Comment from "../models/comment.model.js";
import Invitation from "../models/invitation.model.js";
import Notification from "../models/notification.model.js";
import Activity from "../models/activity.model.js";
import { buildScope, invalidateTaskCache } from "./taskCache.js";
import { buildNoteScope, invalidateNoteCache } from "./noteCache.js";
import { invalidateCategoryCache } from "./categoryCache.js";
import { invalidateNotificationCache } from "./notificationCache.js";
import { invalidateWorkspaceCacheForUsers } from "./workspaceCache.js";
import { ejectFromWorkspace, emitWorkspaceChanged } from "./realtime.js";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const destroyCloudinaryIds = async (publicIds = []) => {
  const unique = [...new Set(publicIds.filter(Boolean))];
  if (unique.length === 0) return;

  await Promise.allSettled(
    unique.map((id) =>
      cloudinary.uploader.destroy(id).catch((err) => {
        console.error(`Cloudinary cleanup failed (${id}):`, err.message);
      }),
    ),
  );
};

export const collectAttachmentIds = (tasks = []) =>
  tasks.flatMap((t) => (t.attachments || []).map((a) => a.publicId)).filter(Boolean);

/**
 * Deletes/cleans up every resource belonging to a user across MongoDB,
 * Cloudinary, Redis, and Socket.IO before the User document is removed.
 */
export const cleanupUserResources = async (user) => {
  if (!user?._id) return;

  const userId = user._id;
  const userIdStr = userId.toString();
  const cloudinaryIdsToDestroy = [];

  if (user.profilePic?.publicId) {
    cloudinaryIdsToDestroy.push(user.profilePic.publicId);
  }

  // 1. Owned workspaces: delete everything inside them and eject members.
  const ownedWorkspaces = await Workspace.find({ owner: userId }).lean();
  const ownedWsIds = ownedWorkspaces.map((w) => w._id);
  const affectedWorkspaceMemberIds = new Set([userIdStr]);

  if (ownedWsIds.length > 0) {
    const wsTasks = await Task.find({ workspace: { $in: ownedWsIds } })
      .select("_id attachments")
      .lean();
    cloudinaryIdsToDestroy.push(...collectAttachmentIds(wsTasks));
    const wsTaskIds = wsTasks.map((t) => t._id);

    await Promise.all([
      wsTaskIds.length > 0
        ? Notification.deleteMany({ task: { $in: wsTaskIds } })
        : Promise.resolve(),
      wsTaskIds.length > 0
        ? Comment.deleteMany({ task: { $in: wsTaskIds } })
        : Promise.resolve(),
      Task.deleteMany({ workspace: { $in: ownedWsIds } }),
      Note.deleteMany({ workspace: { $in: ownedWsIds } }),
      Invitation.deleteMany({ workspace: { $in: ownedWsIds } }),
      Activity.deleteMany({ workspace: { $in: ownedWsIds } }),
    ]);

    for (const ws of ownedWorkspaces) {
      for (const m of ws.members || []) {
        const memberId = m.user?.toString();
        if (!memberId) continue;
        affectedWorkspaceMemberIds.add(memberId);
        ejectFromWorkspace(memberId, ws._id);
      }
      await Promise.all([
        invalidateTaskCache(buildScope({ workspaceId: ws._id })),
        invalidateNoteCache(buildNoteScope({ workspaceId: ws._id })),
      ]);
    }

    await Workspace.deleteMany({ _id: { $in: ownedWsIds } });
  }

  // 2. Memberships in other users' workspaces: remove membership & reassign
  //    any tasks/notes this user created so shared team data is preserved.
  const memberWorkspaces = await Workspace.find({
    "members.user": userId,
    owner: { $ne: userId },
  }).lean();

  if (memberWorkspaces.length > 0) {
    for (const ws of memberWorkspaces) {
      affectedWorkspaceMemberIds.add(ws.owner.toString());
      for (const m of ws.members || []) {
        if (m.user) affectedWorkspaceMemberIds.add(m.user.toString());
      }

      await Promise.all([
        Task.updateMany(
          { workspace: ws._id, owner: userId },
          { $set: { owner: ws.owner } },
        ),
        Task.updateMany(
          { workspace: ws._id, assignedTo: userId },
          { $pull: { assignedTo: userId } },
        ),
        Note.updateMany(
          { workspace: ws._id, owner: userId },
          { $set: { owner: ws.owner } },
        ),
        Note.updateMany(
          { workspace: ws._id, lastEditedBy: userId },
          { $set: { lastEditedBy: null } },
        ),
      ]);

      ejectFromWorkspace(userIdStr, ws._id);
      emitWorkspaceChanged(ws._id, "members");
      await Promise.all([
        invalidateTaskCache(buildScope({ workspaceId: ws._id })),
        invalidateNoteCache(buildNoteScope({ workspaceId: ws._id })),
      ]);
    }

    await Workspace.updateMany(
      { _id: { $in: memberWorkspaces.map((w) => w._id) } },
      { $pull: { members: { user: userId } } },
    );
  }

  // Also pull userId from any remaining task assignees / note editors just in case.
  await Promise.all([
    Task.updateMany({ assignedTo: userId }, { $pull: { assignedTo: userId } }),
    Note.updateMany({ lastEditedBy: userId }, { $set: { lastEditedBy: null } }),
  ]);

  // 3. Personal tasks & notes.
  const personalTasks = await Task.find({ owner: userId, workspace: null })
    .select("_id attachments")
    .lean();
  cloudinaryIdsToDestroy.push(...collectAttachmentIds(personalTasks));
  const personalTaskIds = personalTasks.map((t) => t._id);

  if (personalTaskIds.length > 0) {
    await Promise.all([
      Comment.deleteMany({ task: { $in: personalTaskIds } }),
      Notification.deleteMany({ task: { $in: personalTaskIds } }),
      Note.updateMany(
        { linkedTasks: { $in: personalTaskIds } },
        { $pull: { linkedTasks: { $in: personalTaskIds } } },
      ),
      Task.deleteMany({ _id: { $in: personalTaskIds } }),
    ]);
  }

  await Note.deleteMany({ owner: userId, workspace: null });

  // 4. Categories owned by this user (and unlink from any remaining docs).
  const categoryIds = await Category.find({ owner: userId }).distinct("_id");
  if (categoryIds.length > 0) {
    await Promise.all([
      Task.updateMany(
        { category: { $in: categoryIds } },
        { $set: { category: null } },
      ),
      Note.updateMany(
        { category: { $in: categoryIds } },
        { $set: { category: null } },
      ),
      Category.deleteMany({ _id: { $in: categoryIds } }),
    ]);
  }

  // 5. Comments, invitations, notifications, and activity created by / sent to user.
  const inviteConditions = [{ invitedBy: userId }];
  if (user.email) {
    inviteConditions.push({ email: user.email.toLowerCase().trim() });
  }

  await Promise.all([
    Comment.deleteMany({ author: userId }),
    Comment.updateMany({ mentions: userId }, { $pull: { mentions: userId } }),
    Invitation.deleteMany({ $or: inviteConditions }),
    Notification.deleteMany({ recipient: userId }),
    Activity.deleteMany({ actor: userId }),
  ]);

  // 6. Destroy Cloudinary images & clear Redis caches.
  await Promise.all([
    destroyCloudinaryIds(cloudinaryIdsToDestroy),
    invalidateTaskCache(buildScope({ userId })),
    invalidateNoteCache(buildNoteScope({ userId })),
    invalidateCategoryCache(userIdStr),
    invalidateNotificationCache(userIdStr),
    invalidateWorkspaceCacheForUsers([...affectedWorkspaceMemberIds]),
  ]);
};
