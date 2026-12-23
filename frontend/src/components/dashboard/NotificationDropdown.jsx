import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { Bell } from "lucide-react";
import { getStatus, subscribeStatus } from "../../lib/socket";
import { setCurrentWorkspace } from "../../features/workspaces/workspaceSlice";
import {
  fetchNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../../features/notifications/notificationSlice";

export default function NotificationDropdown() {
  const dispatch = useDispatch();
  const { notifications, unreadCount } = useSelector((state) => state.notifications);
  const { workspaces, currentWorkspace } = useSelector((state) => state.workspaces);
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const socketStatus = useSyncExternalStore(subscribeStatus, getStatus);
  const live = socketStatus === "live";

  // Live: the socket pushes new ones, so this only re-syncs every 5 minutes.
  // Not live: poll every minute (the old behaviour).
  useEffect(() => {
    dispatch(fetchNotifications());
    const interval = setInterval(
      () => dispatch(fetchNotifications()),
      live ? 300000 : 60000,
    );
    return () => clearInterval(interval);
  }, [dispatch, live]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    function handleEscape(e) {
      if (e.key === "Escape") setIsOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Opens the thing the notification is about: switches to the task's
  // workspace if needed, then the dashboard opens the task's drawer.
  const handleOpen = async (n) => {
    if (!n.isRead) {
      dispatch(markNotificationAsRead(n._id))
        .unwrap()
        .catch(() => {});
    }
    if (!n.task) {
      toast.error("That task no longer exists");
      return;
    }
    const targetId = n.task.workspace || null;
    const currentId = currentWorkspace?._id || null;
    if (targetId !== currentId) {
      const target = targetId ? workspaces.find((w) => w._id === targetId) : null;
      if (targetId && !target) {
        toast.error("You no longer have access to that workspace");
        return;
      }
      dispatch(setCurrentWorkspace(target));
    }
    setIsOpen(false);
    navigate(`/?task=${n.task._id}`);
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    try {
      await dispatch(markAllNotificationsAsRead()).unwrap();
      toast.success("All notifications marked as read");
    } catch (err) {
      toast.error(err || "Failed to clear notifications");
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink-600 transition hover:bg-canvas hover:text-ink-900 cursor-pointer"
        title="Notifications"
        aria-label="Notifications"
      >
        <Bell size={16} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-danger-600 text-[9px] font-bold text-white ring-2 ring-surface">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 z-50 mt-2.5 w-80 rounded-2xl border border-line bg-surface p-4 shadow-pop sm:w-96 animate-[modalIn_0.15s_ease-out]">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-ink-900">Notifications</span>
              {unreadCount > 0 && (
                <span className="rounded-full border border-brand-100 bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-600">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-[11px] font-medium text-brand-600 hover:text-brand-700 cursor-pointer"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="mt-3 max-h-80 space-y-1.5 overflow-y-auto pr-1">
            {notifications.length === 0 ? (
              <div className="py-8 text-center text-ink-400">
                <p className="text-xs">No notifications yet.</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n._id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleOpen(n)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleOpen(n);
                    }
                  }}
                  className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
                    n.isRead
                      ? "border-line bg-surface text-ink-400"
                      : "border-brand-100 bg-brand-50/40 text-ink-900"
                  }`}
                >
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold">{n.title}</p>
                    <p className="text-[11px] leading-relaxed text-ink-400">{n.message}</p>
                    <span className="block pt-1 font-mono text-[9px] text-ink-400">
                      {new Date(n.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  {!n.isRead && <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />}
                </div>
              ))
            )}
          </div>
        </div>
      )}
      <style>{`@keyframes modalIn { from { opacity: 0; transform: translateY(-4px) } to { opacity: 1; transform: translateY(0) } }`}</style>
    </div>
  );
}