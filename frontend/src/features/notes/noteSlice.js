import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import noteService from "./noteService";

const initialState = {
  notes: [],
  tags: [],
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
    hasMore: false,
  },
  activeNote: null,
  searchQuery: "",
  selectedTag: "",
  selectedCategory: "All",
  showArchived: false,
  isLoading: false,
  isSaving: false,
  isError: false,
  message: "",
};

const buildNoteParams = (state, pageOverride) => {
  const { searchQuery, selectedTag, selectedCategory, showArchived, pagination } =
    state.notes;
  const { currentWorkspace } = state.workspaces;

  const params = {
    workspace: currentWorkspace?._id ? currentWorkspace._id : "personal",
    archived: showArchived ? "true" : "false",
    page: pageOverride || 1,
    limit: pagination.limit || 20,
  };

  if (selectedCategory && selectedCategory !== "All") {
    params.category = selectedCategory;
  }
  if (selectedTag) {
    params.tag = selectedTag;
  }
  if (searchQuery.trim()) {
    params.search = searchQuery.trim();
  }

  return params;
};

export const fetchNotes = createAsyncThunk(
  "notes/fetchAll",
  async ({ page = 1, append = false } = {}, thunkAPI) => {
    try {
      const res = await noteService.getNotes(
        buildNoteParams(thunkAPI.getState(), page),
      );
      return { ...res, append };
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || error.message,
      );
    }
  },
);

export const refreshNotes = createAsyncThunk(
  "notes/refresh",
  async (_, thunkAPI) => {
    const before = thunkAPI.getState();
    if (before.notes.isSaving) return { skipped: "busy" };
    const params = buildNoteParams(before, 1);
    try {
      const res = await noteService.getNotes(params);
      const after = thunkAPI.getState();
      const sameView =
        JSON.stringify(buildNoteParams(after, 1)) === JSON.stringify(params);
      if (!sameView) return { skipped: "stale" };
      return res;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || error.message,
      );
    }
  },
);

export const fetchNoteTags = createAsyncThunk(
  "notes/fetchTags",
  async (_, thunkAPI) => {
    try {
      const state = thunkAPI.getState();
      const workspace = state.workspaces.currentWorkspace?._id || "personal";
      const archived = state.notes.showArchived ? "true" : "false";
      return await noteService.getNoteTags({ workspace, archived });
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || error.message,
      );
    }
  },
);

export const fetchNoteById = createAsyncThunk(
  "notes/fetchById",
  async (noteId, thunkAPI) => {
    try {
      return await noteService.getNoteById(noteId);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || error.message,
      );
    }
  },
);

export const addNote = createAsyncThunk(
  "notes/add",
  async (noteData, thunkAPI) => {
    try {
      return await noteService.createNote(noteData);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || error.message,
      );
    }
  },
);

export const editNote = createAsyncThunk(
  "notes/edit",
  async ({ noteId, noteData }, thunkAPI) => {
    try {
      return await noteService.updateNote(noteId, noteData);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || error.message,
      );
    }
  },
);

export const togglePinNote = createAsyncThunk(
  "notes/togglePin",
  async (noteId, thunkAPI) => {
    try {
      return await noteService.toggleNotePin(noteId);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || error.message,
      );
    }
  },
);

export const toggleArchiveNote = createAsyncThunk(
  "notes/toggleArchive",
  async (noteId, thunkAPI) => {
    try {
      return await noteService.toggleNoteArchive(noteId);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || error.message,
      );
    }
  },
);

export const removeNote = createAsyncThunk(
  "notes/delete",
  async (noteId, thunkAPI) => {
    try {
      return await noteService.deleteNote(noteId);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || error.message,
      );
    }
  },
);

export const addNoteSubtopics = createAsyncThunk(
  "notes/addSubtopics",
  async ({ noteId, payload }, thunkAPI) => {
    try {
      return await noteService.addSubtopics(noteId, payload);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || error.message,
      );
    }
  },
);

export const editNoteSubtopic = createAsyncThunk(
  "notes/editSubtopic",
  async ({ noteId, subtopicId, payload }, thunkAPI) => {
    try {
      return await noteService.updateSubtopic(noteId, subtopicId, payload);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || error.message,
      );
    }
  },
);

export const toggleNoteSubtopic = createAsyncThunk(
  "notes/toggleSubtopic",
  async ({ noteId, subtopicId }, thunkAPI) => {
    try {
      return await noteService.toggleSubtopic(noteId, subtopicId);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || error.message,
      );
    }
  },
);

export const removeNoteSubtopic = createAsyncThunk(
  "notes/removeSubtopic",
  async ({ noteId, subtopicId }, thunkAPI) => {
    try {
      return await noteService.deleteSubtopic(noteId, subtopicId);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || error.message,
      );
    }
  },
);

const sortNotes = (notes) =>
  [...notes].sort((a, b) => {
    if (Boolean(b.isPinned) !== Boolean(a.isPinned)) {
      return b.isPinned ? 1 : -1;
    }
    return new Date(b.updatedAt) - new Date(a.updatedAt);
  });

const upsertNoteInState = (state, updated) => {
  if (!updated?._id) return;
  const matchesArchiveView = Boolean(updated.isArchived) === state.showArchived;
  const idx = state.notes.findIndex((n) => n._id === updated._id);

  if (!matchesArchiveView) {
    if (idx !== -1) state.notes.splice(idx, 1);
    if (state.activeNote?._id === updated._id) {
      state.activeNote = state.notes[0] || null;
    }
    return;
  }

  if (idx !== -1) {
    state.notes[idx] = updated;
  } else {
    state.notes.unshift(updated);
  }
  state.notes = sortNotes(state.notes);

  if (state.activeNote?._id === updated._id) {
    state.activeNote = updated;
  }
};

export const noteSlice = createSlice({
  name: "notes",
  initialState,
  reducers: {
    setActiveNote: (state, action) => {
      state.activeNote = action.payload;
    },
    setNoteSearchQuery: (state, action) => {
      state.searchQuery = action.payload;
    },
    setSelectedNoteTag: (state, action) => {
      state.selectedTag = action.payload;
    },
    setSelectedNoteCategory: (state, action) => {
      state.selectedCategory = action.payload;
    },
    setShowArchivedNotes: (state, action) => {
      state.showArchived = Boolean(action.payload);
      state.selectedTag = "";
    },
    resetNoteFilters: (state) => {
      state.searchQuery = "";
      state.selectedTag = "";
      state.selectedCategory = "All";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotes.pending, (state, action) => {
        if (!action.meta.arg?.append) state.isLoading = true;
        state.isError = false;
      })
      .addCase(fetchNotes.fulfilled, (state, action) => {
        state.isLoading = false;
        const { notes = [], pagination } = action.payload.data || {};
        if (action.payload.append) {
          const existingIds = new Set(state.notes.map((n) => n._id));
          state.notes.push(...notes.filter((n) => !existingIds.has(n._id)));
        } else {
          state.notes = notes;
        }
        if (pagination) state.pagination = pagination;

        if (state.activeNote) {
          const refreshed = state.notes.find(
            (n) => n._id === state.activeNote._id,
          );
          if (refreshed) {
            state.activeNote = refreshed;
          } else if (!action.payload.append) {
            state.activeNote = state.notes[0] || null;
          }
        } else if (!action.payload.append && state.notes.length > 0) {
          state.activeNote = state.notes[0];
        }
      })
      .addCase(fetchNotes.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload || "Failed to load notes";
      })
      .addCase(refreshNotes.fulfilled, (state, action) => {
        if (action.payload?.skipped) return;
        const { notes = [], pagination } = action.payload.data || {};
        state.notes = notes;
        if (pagination) state.pagination = pagination;
        if (state.activeNote) {
          const refreshed = notes.find((n) => n._id === state.activeNote._id);
          if (refreshed) state.activeNote = refreshed;
        }
      })
      .addCase(fetchNoteTags.fulfilled, (state, action) => {
        state.tags = action.payload.data || [];
      })
      .addCase(fetchNoteById.fulfilled, (state, action) => {
        const note = action.payload.data;
        if (note) {
          state.activeNote = note;
          upsertNoteInState(state, note);
        }
      })
      .addCase(addNote.pending, (state) => {
        state.isSaving = true;
      })
      .addCase(addNote.fulfilled, (state, action) => {
        state.isSaving = false;
        const note = action.payload.data;
        if (note) {
          upsertNoteInState(state, note);
          state.activeNote = note;
          state.pagination.total += 1;
        }
      })
      .addCase(addNote.rejected, (state, action) => {
        state.isSaving = false;
        state.isError = true;
        state.message = action.payload || "Failed to create note";
      })
      .addCase(editNote.pending, (state) => {
        state.isSaving = true;
      })
      .addCase(editNote.fulfilled, (state, action) => {
        state.isSaving = false;
        upsertNoteInState(state, action.payload.data);
      })
      .addCase(editNote.rejected, (state, action) => {
        state.isSaving = false;
        state.isError = true;
        state.message = action.payload || "Failed to save note";
      })
      .addCase(togglePinNote.fulfilled, (state, action) => {
        upsertNoteInState(state, action.payload.data);
      })
      .addCase(toggleArchiveNote.fulfilled, (state, action) => {
        upsertNoteInState(state, action.payload.data);
      })
      .addCase(removeNote.fulfilled, (state, action) => {
        const { noteId } = action.payload;
        state.notes = state.notes.filter((n) => n._id !== noteId);
        state.pagination.total = Math.max(0, state.pagination.total - 1);
        if (state.activeNote?._id === noteId) {
          state.activeNote = state.notes[0] || null;
        }
      })
      .addCase(addNoteSubtopics.pending, (state) => {
        state.isSaving = true;
      })
      .addCase(addNoteSubtopics.fulfilled, (state, action) => {
        state.isSaving = false;
        upsertNoteInState(state, action.payload.data);
      })
      .addCase(addNoteSubtopics.rejected, (state) => {
        state.isSaving = false;
      })
      .addCase(editNoteSubtopic.pending, (state) => {
        state.isSaving = true;
      })
      .addCase(editNoteSubtopic.fulfilled, (state, action) => {
        state.isSaving = false;
        upsertNoteInState(state, action.payload.data);
      })
      .addCase(editNoteSubtopic.rejected, (state) => {
        state.isSaving = false;
      })
      .addCase(toggleNoteSubtopic.fulfilled, (state, action) => {
        upsertNoteInState(state, action.payload.data);
      })
      .addCase(removeNoteSubtopic.fulfilled, (state, action) => {
        upsertNoteInState(state, action.payload.data);
      });
  },
});

export const {
  setActiveNote,
  setNoteSearchQuery,
  setSelectedNoteTag,
  setSelectedNoteCategory,
  setShowArchivedNotes,
  resetNoteFilters,
} = noteSlice.actions;

export default noteSlice.reducer;
