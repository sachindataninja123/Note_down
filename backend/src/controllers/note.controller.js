import mongoose from "mongoose";
import Note, { normalizeTags } from "../models/note.model.js";
import Category from "../models/category.model.js";
import Task from "../models/task.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { isWorkspaceMember } from "../utils/taskAccess.js";
import { getAccessibleNote, canDeleteNote } from "../utils/noteAccess.js";
import {
  buildNoteScope,
  scopeFromNote,
  getCachedNotes,
  setCachedNotes,
  invalidateNoteCache,
} from "../utils/noteCache.js";
import { emitNoteEvent } from "../utils/realtime.js";

const NOTE_POPULATE = [
  { path: "category", select: "name color icon" },
  { path: "owner", select: "name email profilePic.url" },
  { path: "lastEditedBy", select: "name email profilePic.url" },
  { path: "linkedTasks", select: "title status priority dueDate" },
];

const resolveScope = async (workspaceParam, user) => {
  if (workspaceParam && workspaceParam !== "personal") {
    if (!mongoose.isValidObjectId(workspaceParam)) {
      throw new ApiError(400, "Invalid workspace ID");
    }
    const allowed = await isWorkspaceMember(workspaceParam, user);
    if (!allowed) {
      throw new ApiError(403, "You do not have access to this workspace");
    }
    return {
      match: { workspace: new mongoose.Types.ObjectId(workspaceParam) },
      scope: buildNoteScope({ workspaceId: workspaceParam }),
    };
  }

  return {
    match: { owner: user._id, workspace: null },
    scope: buildNoteScope({ userId: user._id }),
  };
};

const validateCategoryId = async (categoryId, userId) => {
  if (!categoryId) return null;
  if (!mongoose.isValidObjectId(categoryId)) {
    throw new ApiError(400, "Invalid category ID");
  }
  const exists = await Category.exists({ _id: categoryId, owner: userId });
  if (!exists) {
    throw new ApiError(404, "Category not found");
  }
  return categoryId;
};

const validateLinkedTasks = async (linkedTasks, workspaceId, userId) => {
  if (linkedTasks === undefined || linkedTasks === null) return undefined;
  if (!Array.isArray(linkedTasks)) {
    throw new ApiError(400, "linkedTasks must be an array of task IDs");
  }

  const uniqueIds = [...new Set(linkedTasks.map((id) => String(id).trim()).filter(Boolean))];
  if (uniqueIds.length === 0) return [];

  for (const id of uniqueIds) {
    if (!mongoose.isValidObjectId(id)) {
      throw new ApiError(400, "Invalid task ID in linkedTasks");
    }
  }

  const scopeFilter = workspaceId
    ? { _id: { $in: uniqueIds }, workspace: workspaceId }
    : { _id: { $in: uniqueIds }, workspace: null, owner: userId };

  const accessibleCount = await Task.countDocuments(scopeFilter);
  if (accessibleCount !== uniqueIds.length) {
    throw new ApiError(
      400,
      "All linked tasks must exist in the same personal or workspace scope",
    );
  }

  return uniqueIds;
};

const parsePagination = (query) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const rawLimit = Number.parseInt(query.limit, 10) || 20;
  const limit = Math.min(100, Math.max(1, rawLimit));
  return { page, limit, skip: (page - 1) * limit };
};

const toExcerpt = (content = "", maxLen = 200) => {
  const plain = content.replace(/\s+/g, " ").trim();
  if (plain.length <= maxLen) return plain;
  return `${plain.slice(0, maxLen).trimEnd()}...`;
};

const sanitizeSubtopics = (rawSubtopics) => {
  if (rawSubtopics === undefined) return undefined;
  if (!Array.isArray(rawSubtopics)) {
    throw new ApiError(400, "subtopics must be an array");
  }
  const cleaned = [];
  for (const item of rawSubtopics) {
    if (!item || typeof item.title !== "string" || !item.title.trim()) {
      throw new ApiError(400, "Each subtopic must have a non-empty title");
    }
    cleaned.push({
      ...(item._id && mongoose.isValidObjectId(item._id) ? { _id: item._id } : {}),
      title: item.title.trim(),
      content: typeof item.content === "string" ? item.content : "",
      revised: Boolean(item.revised),
    });
  }
  return cleaned;
};

// POST /api/v1/notes
export const createNote = asyncHandler(async (req, res) => {
  const {
    title,
    content,
    subtopics,
    tags,
    category,
    workspace,
    isPinned,
    linkedTasks,
  } = req.body || {};

  if (!title || typeof title !== "string" || !title.trim()) {
    throw new ApiError(400, "Note title is required");
  }

  if (content !== undefined && typeof content !== "string") {
    throw new ApiError(400, "Note content must be a string");
  }

  let workspaceId = null;
  if (workspace) {
    if (!mongoose.isValidObjectId(workspace)) {
      throw new ApiError(400, "Invalid workspace ID");
    }
    const allowed = await isWorkspaceMember(workspace, req.user);
    if (!allowed) {
      throw new ApiError(403, "You are not a member of this workspace");
    }
    workspaceId = workspace;
  }

  const validCategory = await validateCategoryId(category, req.user._id);
  const validLinkedTasks = await validateLinkedTasks(
    linkedTasks,
    workspaceId,
    req.user._id,
  );
  const validSubtopics = sanitizeSubtopics(subtopics);

  const note = await Note.create({
    title: title.trim(),
    content: content ?? "",
    subtopics: validSubtopics ?? [],
    tags: normalizeTags(tags),
    category: validCategory,
    workspace: workspaceId,
    owner: req.user._id,
    lastEditedBy: req.user._id,
    isPinned: Boolean(isPinned),
    linkedTasks: validLinkedTasks ?? [],
  });

  await invalidateNoteCache(scopeFromNote(note));
  emitNoteEvent(req, note, "note:upserted");

  const populated = await note.populate(NOTE_POPULATE);

  return res
    .status(201)
    .json(new ApiResponse(201, populated, "Note created successfully"));
});

// GET /api/v1/notes
export const getAllNotes = asyncHandler(async (req, res) => {
  const {
    workspace,
    category,
    tag,
    pinned,
    archived = "false",
    search,
    summary,
  } = req.query;

  const { match, scope } = await resolveScope(workspace, req.user);
  const query = { ...match };

  if (archived === "true") {
    query.isArchived = true;
  } else if (archived !== "all") {
    query.isArchived = false;
  }

  if (pinned === "true") query.isPinned = true;
  if (pinned === "false") query.isPinned = false;

  if (category && category !== "All") {
    if (!mongoose.isValidObjectId(category)) {
      throw new ApiError(400, "Invalid category ID");
    }
    query.category = category;
  }

  if (tag && typeof tag === "string" && tag.trim()) {
    query.tags = tag.trim().toLowerCase();
  }

  const hasSearch = Boolean(search && typeof search === "string" && search.trim());
  if (hasSearch) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.$or = [
      { title: { $regex: escaped, $options: "i" } },
      { content: { $regex: escaped, $options: "i" } },
      { tags: { $regex: escaped, $options: "i" } },
      { "subtopics.title": { $regex: escaped, $options: "i" } },
      { "subtopics.content": { $regex: escaped, $options: "i" } },
    ];
  }

  const { page, limit, skip } = parsePagination(req.query);
  const isSummary = summary === "true";
  const cacheable = !hasSearch;

  if (cacheable) {
    const cached = await getCachedNotes(scope, req.query);
    if (cached) {
      return res
        .status(200)
        .json(new ApiResponse(200, cached, "Notes fetched successfully"));
    }
  }

  const [rawNotes, total] = await Promise.all([
    Note.find(query)
      .populate(NOTE_POPULATE)
      .sort({ isPinned: -1, updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Note.countDocuments(query),
  ]);

  const notes = isSummary
    ? rawNotes.map(({ content, ...rest }) => ({
        ...rest,
        excerpt: toExcerpt(content),
      }))
    : rawNotes;

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const payload = {
    notes,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages,
    },
  };

  if (cacheable) {
    setCachedNotes(scope, req.query, payload);
  }

  return res
    .status(200)
    .json(new ApiResponse(200, payload, "Notes fetched successfully"));
});

// GET /api/v1/notes/tags
export const getNoteTags = asyncHandler(async (req, res) => {
  const { workspace, archived = "false" } = req.query;
  const { match } = await resolveScope(workspace, req.user);

  const matchStage = { ...match };
  if (archived === "true") {
    matchStage.isArchived = true;
  } else if (archived !== "all") {
    matchStage.isArchived = false;
  }

  const tags = await Note.aggregate([
    { $match: matchStage },
    { $unwind: "$tags" },
    { $group: { _id: "$tags", count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $project: { _id: 0, tag: "$_id", count: 1 } },
  ]);

  return res
    .status(200)
    .json(new ApiResponse(200, tags, "Note tags fetched successfully"));
});

// GET /api/v1/notes/:id
export const getNoteById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid Note ID");

  const note = await getAccessibleNote(id, req.user);
  if (!note) throw new ApiError(404, "Note not found");

  await note.populate(NOTE_POPULATE);

  return res
    .status(200)
    .json(new ApiResponse(200, note, "Note fetched successfully"));
});

// PUT /api/v1/notes/:id
export const updateNote = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const {
    title,
    content,
    subtopics,
    tags,
    category,
    isPinned,
    isArchived,
    linkedTasks,
  } = req.body || {};

  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid Note ID");

  const note = await getAccessibleNote(id, req.user);
  if (!note) throw new ApiError(404, "Note not found");

  if (title !== undefined) {
    if (typeof title !== "string" || !title.trim()) {
      throw new ApiError(400, "Note title cannot be empty");
    }
    note.title = title.trim();
  }

  if (content !== undefined) {
    if (typeof content !== "string") {
      throw new ApiError(400, "Note content must be a string");
    }
    note.content = content;
  }

  if (subtopics !== undefined) {
    note.subtopics = sanitizeSubtopics(subtopics);
  }

  if (tags !== undefined) {
    note.tags = normalizeTags(tags);
  }

  if (category !== undefined) {
    const incoming = category ? String(category) : null;
    const current = note.category ? String(note.category) : null;
    if (incoming !== current) {
      note.category = await validateCategoryId(incoming, req.user._id);
    }
  }

  if (linkedTasks !== undefined) {
    note.linkedTasks = await validateLinkedTasks(
      linkedTasks,
      note.workspace,
      req.user._id,
    );
  }

  if (isArchived !== undefined) {
    note.isArchived = Boolean(isArchived);
    if (note.isArchived) note.isPinned = false;
  }

  if (isPinned !== undefined && !note.isArchived) {
    note.isPinned = Boolean(isPinned);
  }

  note.lastEditedBy = req.user._id;
  await note.save();

  await invalidateNoteCache(scopeFromNote(note));
  emitNoteEvent(req, note, "note:upserted");

  await note.populate(NOTE_POPULATE);

  return res
    .status(200)
    .json(new ApiResponse(200, note, "Note updated successfully"));
});

// PATCH /api/v1/notes/:id/pin
export const toggleNotePin = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid Note ID");

  const note = await getAccessibleNote(id, req.user);
  if (!note) throw new ApiError(404, "Note not found");

  if (note.isArchived && !note.isPinned) {
    throw new ApiError(400, "Unarchive the note before pinning it");
  }

  note.isPinned = !note.isPinned;
  note.lastEditedBy = req.user._id;
  await note.save();

  await invalidateNoteCache(scopeFromNote(note));
  emitNoteEvent(req, note, "note:upserted");

  await note.populate(NOTE_POPULATE);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        note,
        note.isPinned ? "Note pinned" : "Note unpinned",
      ),
    );
});

// PATCH /api/v1/notes/:id/archive
export const toggleNoteArchive = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid Note ID");

  const note = await getAccessibleNote(id, req.user);
  if (!note) throw new ApiError(404, "Note not found");

  note.isArchived = !note.isArchived;
  if (note.isArchived) note.isPinned = false;
  note.lastEditedBy = req.user._id;
  await note.save();

  await invalidateNoteCache(scopeFromNote(note));
  emitNoteEvent(req, note, "note:upserted");

  await note.populate(NOTE_POPULATE);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        note,
        note.isArchived ? "Note archived" : "Note restored",
      ),
    );
});

// DELETE /api/v1/notes/:id
export const deleteNote = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid Note ID");

  const note = await Note.findById(id);
  if (!note) throw new ApiError(404, "Note not found");

  const allowed = await canDeleteNote(note, req.user);
  if (!allowed) {
    throw new ApiError(403, "You do not have permission to delete this note");
  }

  await Note.findByIdAndDelete(id);

  await invalidateNoteCache(scopeFromNote(note));
  emitNoteEvent(req, note, "note:deleted");

  return res
    .status(200)
    .json(new ApiResponse(200, { noteId: note._id }, "Note deleted successfully"));
});

// POST /api/v1/notes/:id/subtopics (supports single { title, content } or bulk { items: [...] })
export const addSubtopic = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { title, content, items } = req.body || {};

  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid Note ID");

  const note = await getAccessibleNote(id, req.user);
  if (!note) throw new ApiError(404, "Note not found");

  const incoming = Array.isArray(items)
    ? items
    : title !== undefined
      ? [{ title, content }]
      : [];

  if (incoming.length === 0) {
    throw new ApiError(400, "Provide a subtopic title or items array");
  }

  const parsed = sanitizeSubtopics(incoming);
  note.subtopics.push(...parsed);
  note.lastEditedBy = req.user._id;
  await note.save();

  await invalidateNoteCache(scopeFromNote(note));
  emitNoteEvent(req, note, "note:upserted");
  await note.populate(NOTE_POPULATE);

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        note,
        parsed.length > 1 ? "Subtopics added" : "Subtopic added",
      ),
    );
});

// PUT /api/v1/notes/:id/subtopics/:subtopicId
export const updateSubtopic = asyncHandler(async (req, res) => {
  const { id, subtopicId } = req.params;
  const { title, content, revised } = req.body || {};

  if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(subtopicId)) {
    throw new ApiError(400, "Invalid ID");
  }

  const note = await getAccessibleNote(id, req.user);
  if (!note) throw new ApiError(404, "Note not found");

  const subtopic = note.subtopics.id(subtopicId);
  if (!subtopic) throw new ApiError(404, "Subtopic not found");

  if (title !== undefined) {
    if (typeof title !== "string" || !title.trim()) {
      throw new ApiError(400, "Subtopic title cannot be empty");
    }
    subtopic.title = title.trim();
  }
  if (content !== undefined) {
    if (typeof content !== "string") {
      throw new ApiError(400, "Subtopic content must be a string");
    }
    subtopic.content = content;
  }
  if (revised !== undefined) {
    subtopic.revised = Boolean(revised);
  }

  note.lastEditedBy = req.user._id;
  await note.save();

  await invalidateNoteCache(scopeFromNote(note));
  emitNoteEvent(req, note, "note:upserted");
  await note.populate(NOTE_POPULATE);

  return res
    .status(200)
    .json(new ApiResponse(200, note, "Subtopic updated successfully"));
});

// PATCH /api/v1/notes/:id/subtopics/:subtopicId/toggle
export const toggleSubtopicRevised = asyncHandler(async (req, res) => {
  const { id, subtopicId } = req.params;

  if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(subtopicId)) {
    throw new ApiError(400, "Invalid ID");
  }

  const note = await getAccessibleNote(id, req.user);
  if (!note) throw new ApiError(404, "Note not found");

  const subtopic = note.subtopics.id(subtopicId);
  if (!subtopic) throw new ApiError(404, "Subtopic not found");

  subtopic.revised = !subtopic.revised;
  note.lastEditedBy = req.user._id;
  await note.save();

  await invalidateNoteCache(scopeFromNote(note));
  emitNoteEvent(req, note, "note:upserted");
  await note.populate(NOTE_POPULATE);

  return res
    .status(200)
    .json(new ApiResponse(200, note, "Subtopic revision status updated"));
});

// DELETE /api/v1/notes/:id/subtopics/:subtopicId
export const deleteSubtopic = asyncHandler(async (req, res) => {
  const { id, subtopicId } = req.params;

  if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(subtopicId)) {
    throw new ApiError(400, "Invalid ID");
  }

  const note = await getAccessibleNote(id, req.user);
  if (!note) throw new ApiError(404, "Note not found");

  const subtopic = note.subtopics.id(subtopicId);
  if (!subtopic) throw new ApiError(404, "Subtopic not found");

  subtopic.deleteOne();
  note.lastEditedBy = req.user._id;
  await note.save();

  await invalidateNoteCache(scopeFromNote(note));
  emitNoteEvent(req, note, "note:upserted");
  await note.populate(NOTE_POPULATE);

  return res
    .status(200)
    .json(new ApiResponse(200, note, "Subtopic deleted successfully"));
});
