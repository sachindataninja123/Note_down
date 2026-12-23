import api from "../../api/axiosInstance";

const getNotes = async (params = {}) => {
  const response = await api.get("/notes", { params });
  return response.data;
};

const getNoteTags = async (params = {}) => {
  const response = await api.get("/notes/tags", { params });
  return response.data;
};

const getNoteById = async (noteId) => {
  const response = await api.get(`/notes/${noteId}`);
  return response.data;
};

const createNote = async (noteData) => {
  const response = await api.post("/notes", noteData);
  return response.data;
};

const updateNote = async (noteId, noteData) => {
  const response = await api.put(`/notes/${noteId}`, noteData);
  return response.data;
};

const toggleNotePin = async (noteId) => {
  const response = await api.patch(`/notes/${noteId}/pin`);
  return response.data;
};

const toggleNoteArchive = async (noteId) => {
  const response = await api.patch(`/notes/${noteId}/archive`);
  return response.data;
};

const deleteNote = async (noteId) => {
  const response = await api.delete(`/notes/${noteId}`);
  return { noteId, ...response.data };
};

// --- SUBTOPICS ---

const addSubtopics = async (noteId, payload) => {
  const response = await api.post(`/notes/${noteId}/subtopics`, payload);
  return response.data;
};

const updateSubtopic = async (noteId, subtopicId, payload) => {
  const response = await api.put(
    `/notes/${noteId}/subtopics/${subtopicId}`,
    payload,
  );
  return response.data;
};

const toggleSubtopic = async (noteId, subtopicId) => {
  const response = await api.patch(
    `/notes/${noteId}/subtopics/${subtopicId}/toggle`,
  );
  return response.data;
};

const deleteSubtopic = async (noteId, subtopicId) => {
  const response = await api.delete(
    `/notes/${noteId}/subtopics/${subtopicId}`,
  );
  return response.data;
};

const noteService = {
  getNotes,
  getNoteTags,
  getNoteById,
  createNote,
  updateNote,
  toggleNotePin,
  toggleNoteArchive,
  deleteNote,
  addSubtopics,
  updateSubtopic,
  toggleSubtopic,
  deleteSubtopic,
};

export default noteService;
