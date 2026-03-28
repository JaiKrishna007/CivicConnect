import React from "react";

interface SLABadgeProps {
  dueDate?: number;
  status: string;
  compact?: boolean;
}

export function SLABadge({ dueDate, status, compact = false }: SLABadgeProps) {
  if (!dueDate || status === "Resolved") return null;

  const now = Date.now();
  const diff = dueDate - now;
  const isOverdue = diff < 0;
  const hoursAbs = Math.abs(diff) / (1000 * 60 * 60);
  const daysAbs = hoursAbs / 24;

  let label = "";
  let colorClass = "";
  let icon = "";

  if (isOverdue) {
    icon = "🚨";
    colorClass = compact
      ? "bg-red-100 text-red-700 border-red-200"
      : "bg-red-50 text-red-700 border-red-200";
    label = hoursAbs < 24
      ? `Overdue by ${Math.round(hoursAbs)}h`
      : `Overdue by ${Math.round(daysAbs)}d`;
  } else if (hoursAbs < 24) {
    icon = "⚠️";
    colorClass = compact
      ? "bg-orange-100 text-orange-700 border-orange-200"
      : "bg-orange-50 text-orange-700 border-orange-200";
    label = `Due in ${Math.round(hoursAbs)}h`;
  } else if (daysAbs < 3) {
    icon = "⏰";
    colorClass = compact
      ? "bg-yellow-100 text-yellow-700 border-yellow-200"
      : "bg-yellow-50 text-yellow-700 border-yellow-200";
    label = `Due in ${Math.round(daysAbs)}d`;
  } else {
    icon = "📅";
    colorClass = compact
      ? "bg-green-100 text-green-700 border-green-200"
      : "bg-green-50 text-green-700 border-green-200";
    label = `Due ${new Date(dueDate).toLocaleDateString()}`;
  }

  if (compact) {
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${colorClass}`}>
        {icon} {label}
      </span>
    );
  }

  return (
    <div className={`rounded-lg p-3 border ${colorClass} flex items-center gap-3`}>
      <span className="text-xl">{icon}</span>
      <div>
        <p className="text-sm font-semibold">{isOverdue ? "SLA Overdue" : "SLA Deadline"}</p>
        <p className="text-xs opacity-80">{label} · Due {new Date(dueDate).toLocaleString()}</p>
      </div>
    </div>
  );
}
