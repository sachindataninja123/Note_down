import Note from "../models/note.model.js";
import Workspace from "../models/workspace.model.js";
import { isWorkspaceMember } from "./taskAccess.js";

/**
 * Returns the note if the user owns it (personal note) or is a member of its
 * workspace; otherwise returns null.
 */
export const getAccessibleNote = async (noteId, user) => {
  const note = await Note.findById(noteId);
  if (!note) return null;

  if (!note.workspace) {
    return note.owner.toString() === user._id.toString() ? note : null;
  }

  const isMember = await isWorkspaceMember(note.workspace, user);
  return isMember ? note : null;
};

/**
 * Only the note owner or a workspace owner/admin can permanently delete a note.
 */
export const canDeleteNote = async (note, user) => {
  if (note.owner.toString() === user._id.toString()) return true;
  if (!note.workspace) return false;

  const workspace = await Workspace.exists({
    _id: note.workspace,
    $or: [
      { owner: user._id },
      { members: { $elemMatch: { user: user._id, role: "admin" } } },
    ],
  });
  return Boolean(workspace);
};
