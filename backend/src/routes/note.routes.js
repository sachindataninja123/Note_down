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
} from "../controllers/note.controller.js";
import { isAuth } from "../middlewares/isAuth.js";

const noteRouter = express.Router();

noteRouter.use(isAuth);

noteRouter.route("/").post(createNote).get(getAllNotes);
noteRouter.get("/tags", getNoteTags);
noteRouter.route("/:id").get(getNoteById).put(updateNote).delete(deleteNote);
noteRouter.patch("/:id/pin", toggleNotePin);
noteRouter.patch("/:id/archive", toggleNoteArchive);

export default noteRouter;
