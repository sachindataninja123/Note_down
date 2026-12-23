import { useState, useEffect, useMemo, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import {
  fetchTasks,
  removeTask,
  setSearchQuery,
  setViewMode,
} from "../features/tasks/taskSlice";
import { getTaskStatus } from "../features/tasks/taskStatus";
import { fetchCategories } from "../features/categories/categorySlice";

import AppShell from "../components/layout/AppShell";
import EmptyState from "../components/ui/EmptyState";
import Button from "../components/ui/Button";
import { ClipboardList, Plus, Search } from "lucide-react";
import StatsGrid from "../components/dashboard/StatsGrid";
import FilterBar from "../components/dashboard/FilterBar";
import KanbanBoard from "../components/dashboard/KanbanBoard";
import CalendarView from "../components/dashboard/CalenderView";
import TaskDrawer from "../components/dashboard/TaskDrawer";
import ViewSwitcher from "../components/dashboard/ViewSwitcher";
import TaskItem from "../components/dashboard/TaskItem";
import CreateTaskModal from "../components/dashboard/CreateTaskModal";
import DeleteConfirmModal from "../components/dashboard/DeleteConfirmModal";
import EditTaskModal from "../components/dashboard/EditTaskModal";
import ManageCategoriesModal from "../components/dashboard/ManageCategoriesModal";

export default function Dashboard() {
  const dispatch = useDispatch();

  const { tasks, statusFilter, searchQuery, assignedToMe, isLoading, viewMode } =
    useSelector((state) => state.tasks);
  const { selectedCategory } = useSelector((state) => state.categories);
  const { currentWorkspace } = useSelector((state) => state.workspaces);
  const user = useSelector((state) => state.auth.user);

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deleteTaskTarget, setDeleteTaskTarget] = useState(null);
  const [openTaskId, setOpenTaskId] = useState(null);
  const [mobileSearch, setMobileSearch] = useState(searchQuery);

  useEffect(() => {
    const t = setTimeout(() => {
      if (mobileSearch !== searchQuery) {
        dispatch(setSearchQuery(mobileSearch));
      }
    }, 350);
    return () => clearTimeout(t);
  }, [mobileSearch, searchQuery, dispatch]);
  // `?task=<id>` comes from clicking a notification. The drawer opens as soon
  // as that task is in the loaded list (it may first need its workspace's
  // tasks to load); derived, so no state is set in an effect.
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTaskId = searchParams.get("task");
  const requestedIsLoaded = Boolean(
    requestedTaskId && tasks.some((t) => t._id === requestedTaskId),
  );
  const drawerTaskId = openTaskId || (requestedIsLoaded ? requestedTaskId : null);
  // `n` changes only when a date is chosen, so CreateTaskModal remounts and
  // starts with that due date; a plain "New Task" keeps any unsaved draft.
  const [createSeed, setCreateSeed] = useState({ date: "", n: 0 });

  const openCreate = (date) => {
    if (typeof date === "string") {
      setCreateSeed((prev) => ({ date, n: prev.n + 1 }));
    }
    setIsTaskModalOpen(true);
  };
  const closeDrawer = useCallback(() => {
    setOpenTaskId(null);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("task");
        return next;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  // If the requested task never shows up (deleted, or hidden by a filter),
  // say so instead of doing nothing.
  useEffect(() => {
    if (!requestedTaskId || requestedIsLoaded) return undefined;
    const timer = setTimeout(() => {
      toast.error("Couldn't find that task in this view. It may be deleted or filtered out.");
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete("task");
          return next;
        },
        { replace: true },
      );
    }, 5000);
    return () => clearTimeout(timer);
  }, [requestedTaskId, requestedIsLoaded, setSearchParams]);

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchTasks());
  }, [
    dispatch,
    statusFilter,
    selectedCategory,
    searchQuery,
    currentWorkspace,
    assignedToMe,
    viewMode,
  ]);

  const stats = useMemo(() => {
    const counts = { todo: 0, in_progress: 0, in_review: 0, done: 0 };
    for (const t of tasks) counts[getTaskStatus(t)] += 1;
    const total = tasks.length;
    const progressPercent =
      total === 0 ? 0 : Math.round((counts.done / total) * 100);
    return {
      total,
      todo: counts.todo,
      inProgress: counts.in_progress,
      inReview: counts.in_review,
      completed: counts.done,
      progressPercent,
    };
  }, [tasks]);

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const handleConfirmDelete = async () => {
    if (!deleteTaskTarget) return;

    const taskTitle = deleteTaskTarget.title;
    const deletePromise = dispatch(removeTask(deleteTaskTarget._id)).unwrap();

    toast.promise(deletePromise, {
      loading: "Deleting task...",
      success: `"${taskTitle}" deleted`,
      error: (err) => err || "Failed to delete task",
    });

    try {
      await deletePromise;
      if (drawerTaskId === deleteTaskTarget._id) closeDrawer();
      setDeleteTaskTarget(null);
    } catch {
      // Handled by toast.promise
    }
  };

  return (
    <AppShell
      title="Overview"
      showSearch
      onCreateTask={() => openCreate()}
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink-900">
            {greeting}
            {user?.name ? `, ${user.name.split(" ")[0]}` : ""}
          </h2>
          <p className="text-sm text-ink-400">
            {today} · {currentWorkspace ? currentWorkspace.name : "Personal tasks"}
          </p>
        </div>
        <ViewSwitcher
          value={viewMode}
          onChange={(v) => dispatch(setViewMode(v))}
        />
      </div>

        {/* Mobile task search (header search is hidden below md) */}
        <div className="relative mb-3 md:hidden">
          <Search
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"
          />
          <input
            type="search"
            aria-label="Search tasks"
            placeholder="Search tasks…"
            value={mobileSearch}
            onChange={(e) => setMobileSearch(e.target.value)}
            className="h-10 w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-xs text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:outline-none"
          />
        </div>

        <StatsGrid stats={stats} />
        <FilterBar
          onOpenCategoryModal={() => setIsCategoryModalOpen(true)}
          hideStatus={viewMode !== "list"}
        />

        {isLoading && tasks.length === 0 ? (
          <div className="space-y-3" aria-label="Loading tasks">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-20 animate-pulse rounded-2xl border border-line bg-surface p-4"
              >
                <div className="h-3.5 w-1/3 rounded bg-canvas" />
                <div className="mt-3 h-3 w-1/2 rounded bg-canvas" />
              </div>
            ))}
          </div>
        ) : viewMode === "calendar" ? (
          <CalendarView
            tasks={tasks}
            onOpenTask={setOpenTaskId}
            onCreateOnDate={openCreate}
          />
        ) : viewMode === "board" ? (
          <KanbanBoard tasks={tasks} onOpenTask={(t) => setOpenTaskId(t._id)} />
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No tasks here"
            description="Create a task, or adjust your filters if you expected to see some."
            action={
              <Button icon={Plus} onClick={() => setIsTaskModalOpen(true)}>
                New Task
              </Button>
            }
          />
        ) : (
          <div className="space-y-2.5">
            {tasks.map((task) => (
              <TaskItem
                key={task._id}
                task={task}
                onOpen={(t) => setOpenTaskId(t._id)}
                onEdit={(t) => setEditingTask(t)}
                onRequestDelete={(t) => setDeleteTaskTarget(t)}
              />
            ))}
          </div>
        )}
      {drawerTaskId && (
        <TaskDrawer
          taskId={drawerTaskId}
          onClose={closeDrawer}
          onEdit={(t) => setEditingTask(t)}
          onRequestDelete={(t) => setDeleteTaskTarget(t)}
        />
      )}
      <CreateTaskModal
        key={createSeed.n}
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        initialDueDate={createSeed.date}
      />
      <EditTaskModal
        isOpen={Boolean(editingTask)}
        task={editingTask}
        onClose={() => setEditingTask(null)}
      />
      <ManageCategoriesModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
      />
      <DeleteConfirmModal
        isOpen={Boolean(deleteTaskTarget)}
        taskTitle={deleteTaskTarget?.title || ""}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTaskTarget(null)}
      />
    </AppShell>
  );
}
