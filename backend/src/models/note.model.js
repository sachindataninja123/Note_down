import mongoose from "mongoose";

export const normalizeTags = (rawTags) => {
  if (!Array.isArray(rawTags)) return [];
  const seen = new Set();
  const normalized = [];

  for (const raw of rawTags) {
    if (typeof raw !== "string") continue;
    const tag = raw.trim().toLowerCase();
    if (!tag || tag.length > 30 || seen.has(tag)) continue;
    seen.add(tag);
    normalized.push(tag);
    if (normalized.length >= 20) break;
  }

  return normalized;
};

const subtopicSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Subtopic title is required"],
      trim: true,
      maxlength: [200, "Subtopic title cannot exceed 200 characters"],
    },
    content: {
      type: String,
      default: "",
      maxlength: [100000, "Subtopic content is too large"],
    },
    revised: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

const noteSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Note title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    content: {
      type: String,
      default: "",
      maxlength: [400000, "Note content is too large"],
    },
    subtopics: {
      type: [subtopicSchema],
      default: [],
    },
    tags: {
      type: [String],
      default: [],
      set: normalizeTags,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      default: null,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    lastEditedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    linkedTasks: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Task",
      },
    ],
  },
  {
    timestamps: true,
  },
);

noteSchema.index({ owner: 1, workspace: 1, isArchived: 1, isPinned: -1, updatedAt: -1 });
noteSchema.index({ workspace: 1, isArchived: 1, isPinned: -1, updatedAt: -1 });
noteSchema.index({ owner: 1, tags: 1 });
noteSchema.index(
  {
    title: "text",
    content: "text",
    tags: "text",
    "subtopics.title": "text",
    "subtopics.content": "text",
  },
  {
    weights: { title: 10, "subtopics.title": 7, tags: 5, content: 1, "subtopics.content": 1 },
    name: "note_text_search",
  },
);

const Note = mongoose.model("Note", noteSchema);

export default Note;
