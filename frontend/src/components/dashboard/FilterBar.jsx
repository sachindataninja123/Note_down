import { useDispatch, useSelector } from "react-redux";
import { Plus } from "lucide-react";
import {
  setStatusFilter,
  setAssignedToMeFilter,
} from "../../features/tasks/taskSlice";
import { setSelectedCategory } from "../../features/categories/categorySlice";
import { TASK_STATUSES } from "../../features/tasks/taskStatus";

const STATUS_TABS = [{ value: "all", label: "All" }, ...TASK_STATUSES];

// hideStatus: the Board shows every status as a column, so the tabs are hidden.
export default function FilterBar({ onOpenCategoryModal, hideStatus = false }) {
  const dispatch = useDispatch();
  const statusFilter = useSelector((state) => state.tasks.statusFilter);
  const { categories, selectedCategory } = useSelector(
    (state) => state.categories,
  );
  const assignedToMe = useSelector((state) => state.tasks.assignedToMe);
  const currentWorkspace = useSelector(
    (state) => state.workspaces.currentWorkspace,
  );

  return (
    <div className="mb-4 flex flex-col items-stretch justify-between gap-2.5 rounded-2xl border border-line bg-subtle p-2.5 shadow-card sm:mb-5 sm:p-3 md:flex-row md:items-center">
      {/* Status Segmented Control */}
      {(!hideStatus || currentWorkspace) && (
        <div className="flex w-full items-center gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1 md:w-auto">
          {!hideStatus &&
            STATUS_TABS.map((tab) => {
              const isActive = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => dispatch(setStatusFilter(tab.value))}
                  className={`flex-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-all cursor-pointer select-none active:scale-[0.98] sm:px-3.5 sm:text-xs md:flex-none ${
                    isActive
                      ? "bg-brand-600 text-white shadow-xs"
                      : "text-ink-600 hover:bg-canvas hover:text-ink-900"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          {currentWorkspace && (
            <button
              type="button"
              onClick={() => dispatch(setAssignedToMeFilter(!assignedToMe))}
              className={`shrink-0 rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition-all cursor-pointer select-none active:scale-95 sm:px-3.5 sm:text-xs ${
                assignedToMe
                  ? "border-brand-600 bg-brand-600 text-white"
                  : "border-line bg-surface text-ink-600 hover:border-ink-400/50 hover:text-ink-900"
              }`}
            >
              Assigned to me
            </button>
          )}
        </div>
      )}

      {/* Category Pills */}
      <div className="flex w-full items-center gap-1.5 overflow-x-auto pb-1 scroll-smooth [-ms-overflow-style:none] scrollbar-none [&::-webkit-scrollbar]:hidden sm:gap-2 md:w-auto md:pb-0">
        <button
          type="button"
          onClick={() => dispatch(setSelectedCategory("All"))}
          className={`shrink-0 rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition-all cursor-pointer select-none active:scale-95 sm:px-3.5 sm:text-xs ${
            selectedCategory === "All"
              ? "border-ink-900 bg-ink-900 text-surface shadow-xs"
              : "border-line bg-surface text-ink-600 hover:bg-canvas hover:text-ink-900"
          }`}
        >
          All Tags
        </button>

        {categories.map((cat) => {
          const isSelected = selectedCategory === cat._id;
          return (
            <button
              key={cat._id}
              type="button"
              onClick={() => dispatch(setSelectedCategory(cat._id))}
              style={{
                backgroundColor: isSelected ? cat.color : `${cat.color}18`,
                color: isSelected ? "#FFFFFF" : cat.color,
                borderColor: isSelected ? cat.color : `${cat.color}40`,
              }}
              className="flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition-all cursor-pointer select-none active:scale-95 sm:px-3.5 sm:text-xs"
            >
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: isSelected ? "#FFFFFF" : cat.color }}
              />
              <span className="max-w-28 truncate sm:max-w-36">{cat.name}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenCategoryModal}
          className="shrink-0 rounded-lg border border-line bg-surface p-1.5 text-ink-400 transition hover:border-brand-600/40 hover:bg-canvas hover:text-brand-600 active:scale-95 sm:p-2 cursor-pointer"
          title="Create custom category tag"
          aria-label="Add Category"
        >
          <Plus size={15} />
        </button>
      </div>
    </div>
  );
}
