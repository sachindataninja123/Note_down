import { useMemo } from "react";

export default function StatsGrid({ stats }) {
  const cards = useMemo(
    () => [
      {
        label: "Total Tasks",
        value: stats.total,
        badge: "All",
        valueColor: "text-ink-900",
        badgeClass: "bg-canvas text-ink-600 border border-line",
      },
      {
        label: "To Do",
        value: stats.todo,
        badge: "Not started",
        valueColor: "text-ink-600",
        badgeClass: "bg-canvas text-ink-600 border border-line",
      },
      {
        label: "In Progress",
        value: stats.inProgress,
        badge: stats.inReview ? `${stats.inReview} in review` : "Active",
        valueColor: "text-warning-600",
        badgeClass: "bg-warning-50 text-warning-600 border border-warning-50",
      },
      {
        label: "Done",
        badge: `${stats.progressPercent}%`,
        value: stats.completed,
        valueColor: "text-success-600",
        badgeClass: "bg-success-50 text-success-600 border border-success-50",
        progress: stats.progressPercent,
      },
    ],
    [stats],
  );

  return (
    <div className="mb-4 grid grid-cols-2 gap-2.5 sm:mb-5 sm:gap-3 lg:grid-cols-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-line bg-surface p-3 shadow-card transition-all duration-200 hover:border-ink-400/40 sm:rounded-2xl sm:p-3.5 lg:p-4"
        >
          <div className="flex items-center justify-between gap-1 sm:gap-2">
            <span className="truncate text-[10px] font-bold uppercase tracking-[0.06em] text-ink-400 sm:text-[11px]">
              {card.label}
            </span>

            <span
              className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-semibold leading-none sm:text-[10px] ${card.badgeClass}`}
            >
              {card.badge}
            </span>
          </div>

          <div className="mt-2 flex items-baseline justify-between gap-2 sm:mt-3">
            <span
              className={`truncate text-[22px] font-extrabold leading-none tracking-tight sm:text-[24px] lg:text-[26px] ${card.valueColor}`}
            >
              {card.value}
            </span>

            {card.progress !== undefined && (
              <div className="w-10 shrink-0 self-center sm:w-14 lg:w-16">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-canvas sm:h-2">
                  <div
                    className="h-full rounded-full bg-success-600 transition-all duration-700 ease-out"
                    style={{
                      width: `${Math.min(Math.max(card.progress, 0), 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
