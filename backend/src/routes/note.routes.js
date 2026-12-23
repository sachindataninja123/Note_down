import express from "express";
import {
  createNote,
  getAllNotes,
  getNoteTags,
  getNoteById,
  updateNote,
  toggleNotePin,
  toggleNoteArchive,
  deleteNote,
  addSubtopic,
  updateSubtopic,
  toggleSubtopicRevised,
  deleteSubtopic,
} from "../controllers/note.controller.js";
import { isAuth } from "../middlewares/isAuth.js";

const noteRouter = express.Router();

noteRouter.use(isAuth);

noteRouter.route("/").post(createNote).get(getAllNotes);
noteRouter.get("/tags", getNoteTags);
noteRouter.route("/:id").get(getNoteById).put(updateNote).delete(deleteNote);
noteRouter.patch("/:id/pin", toggleNotePin);
noteRouter.patch("/:id/archive", toggleNoteArchive);

// Subtopics under a topic note
noteRouter.post("/:id/subtopics", addSubtopic);
noteRouter.put("/:id/subtopics/:subtopicId", updateSubtopic);
noteRouter.patch("/:id/subtopics/:subtopicId/toggle", toggleSubtopicRevised);
noteRouter.delete("/:id/subtopics/:subtopicId", deleteSubtopic);

export default noteRouter;
