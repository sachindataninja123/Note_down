import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { X } from "lucide-react";
import {
  fetchComments,
  createComment,
  removeComment,
} from "../../features/comments/commentSlice";
import Button from "../ui/Button";

export default function TaskComments({ taskId }) {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const comments = useSelector(
    (state) => state.comments.commentsByTask[taskId] || [],
  );
  const [input, setInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    dispatch(fetchComments(taskId));
  }, [dispatch, taskId]);

  const handleSubmit = async () => {
    if (!input.trim()) {
      toast.error("Comment cannot be empty");
      return;
    }
    setIsSubmitting(true);
    try {
      await dispatch(createComment({ taskId, text: input.trim() })).unwrap();
      setInput("");
    } catch (err) {
      toast.error(err || "Failed to add comment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (commentId) => {
    try {
      await dispatch(removeComment({ taskId, commentId })).unwrap();
    } catch (err) {
      toast.error(err || "Failed to delete comment");
    }
  };

  return (
    <div>
      <span className="text-[10.5px] font-semibold uppercase tracking-wide text-ink-400">
        Comments
      </span>

      <div className="mt-2.5 space-y-2">
        {comments.map((c) => (
          <div
            key={c._id}
            className="rounded-xl border border-line bg-surface p-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-canvas text-[9px] font-bold text-ink-600">
                  {c.author?.name?.[0]?.toUpperCase() || "U"}
                </div>
                <span className="truncate text-xs font-semibold text-ink-900">
                  {c.author?.name || "User"}
                </span>
                <span className="shrink-0 text-[10px] text-ink-400">
                  {new Date(c.createdAt).toLocaleString()}
                </span>
              </div>

              {c.author?._id === user?._id && (
                <button
                  type="button"
                  onClick={() => handleDelete(c._id)}
                  className="shrink-0 text-ink-400 hover:text-danger-600 cursor-pointer"
                  aria-label="Delete comment"
                >
                  <X size={13} />
                </button>
              )}
            </div>
            <p className="mt-1.5 text-[12px] text-ink-900 wrap-break-word">
              {c.text}
            </p>
          </div>
        ))}

        {comments.length === 0 && (
          <p className="py-1 text-[11px] text-ink-400">No comments yet.</p>
        )}
      </div>

      <div className="mt-2.5 flex gap-2">
        <input
          type="text"
          placeholder="Add a comment... (@Name to mention)"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
          className="w-full min-w-0 rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink-900 placeholder:text-ink-400 outline-none focus:border-brand-600 transition"
        />
        <Button size="sm" loading={isSubmitting} onClick={handleSubmit}>
          Post
        </Button>
      </div>
    </div>
  );
}
