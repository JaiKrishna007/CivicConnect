import React, { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { CommentThread } from "./CommentThread";
import { SLABadge } from "./SLABadge";
import { ComplaintTimeline } from "./ComplaintTimeline";

interface CitizenComplaint {
  _id: string;
  _creationTime: number;
  title: string;
  description: string;
  category: string;
  location: string;
  status: "Pending" | "In Progress" | "Resolved";
  department?: string;
  priority?: "Low" | "Medium" | "High" | "Critical";
  aiSummary?: string;
  aiRoutingDone?: boolean;
  dueDate?: number;
  assignedToName?: string;
  adminNotes?: string;
  seenByAdmin?: boolean;
  seenAt?: number;
  seenByAdminName?: string;
}

interface CitizenComplaintDrawerProps {
  complaint: CitizenComplaint;
  onClose: () => void;
  onOpenFullDetails: () => void;
}

const PRIORITY_COLORS: Record<string, string> = {
  Low: "bg-surface text-gray-400 border-white/10",
  Medium: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
  High: "bg-orange-500/10 text-orange-500 border-orange-500/20",
  Critical: "bg-red-500/10 text-red-500 border-red-500/20",
};

const DEPT_ICONS: Record<string, string> = {
  "Roads & Infrastructure": "🛣️",
  "Sanitation & Waste": "🗑️",
  "Electrical & Lighting": "💡",
  "Water & Utilities": "💧",
  "Parks & Environment": "🌳",
  "Public Safety": "🚨",
  "General Administration": "🏛️",
};

function formatEta(dueDate?: number) {
  if (!dueDate) return "ETA not available yet";
  const diffMs = dueDate - Date.now();
  const absHours = Math.round(Math.abs(diffMs) / (1000 * 60 * 60));
  if (diffMs < 0) {
    return absHours < 24 ? `Overdue by ${absHours}h` : `Overdue by ${Math.round(absHours / 24)}d`;
  }
  return absHours < 24 ? `Due in ${absHours}h` : `Due in ${Math.round(absHours / 24)}d`;
}

export function CitizenComplaintDrawer({
  complaint,
  onClose,
  onOpenFullDetails,
}: CitizenComplaintDrawerProps) {
  const [showAllUpdates, setShowAllUpdates] = useState(false);
  const comments = useQuery(api.complaints.getComments, {
    complaintId: complaint._id as Id<"complaints">,
  });

  const latestComments = useMemo(
    () => (comments ? [...comments].slice(-2).reverse() : []),
    [comments]
  );

  return (
    <>
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity" onClick={onClose} />
      <aside className="fixed right-0 top-0 h-full w-full max-w-xl bg-background border-l border-white/10 shadow-heavy z-50 overflow-y-auto custom-scrollbar animate-slide-in-right text-white">
        
        {/* Header - Glassmorphic */}
        <div className="sticky top-0 bg-surface/80 backdrop-blur-md border-b border-white/10 px-6 py-5 flex items-center justify-between z-10 shadow-glass">
          <div className="min-w-0 flex-1">
            <p className="text-xs uppercase tracking-widest text-secondary font-bold mb-1">Incident Report</p>
            <h2 className="text-xl font-bold text-white truncate pr-4">{complaint.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full glass-button flex items-center justify-center text-secondary hover:text-white transition-colors"
            aria-label="Close details"
          >
            ✕
          </button>
        </div>

        <div className="p-6 space-y-6 pb-24">
          
          {/* AI Banner */}
          <div className="glass-card p-5 border border-primary/20 relative overflow-hidden group">
            <div className="absolute -inset-2 bg-gradient-to-r from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none blur-xl"></div>
            <h3 className="text-xs font-bold tracking-widest uppercase text-primary mb-3 flex items-center gap-2">
               <span className="animate-pulse">✨</span> AI Routing
            </h3>
            {!complaint.aiRoutingDone ? (
              <div className="flex items-center gap-3 text-sm text-secondary">
                <span className="animate-spin inline-block w-4 h-4 border-2 border-primary border-t-transparent rounded-full" />
                Analyzing and routing...
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-surface border border-white/10 flex items-center justify-center text-lg shadow-glass">
                       {DEPT_ICONS[complaint.department ?? ""] ?? "🏛️"}
                    </div>
                    <span className="font-bold text-white text-sm">
                      {complaint.department ?? "General Admin"}
                    </span>
                  </div>
                  {complaint.priority && (
                    <span className={`text-xs px-3 py-1 rounded-full border shadow-glass font-bold uppercase tracking-wider ${PRIORITY_COLORS[complaint.priority]}`}>
                      {complaint.priority}
                    </span>
                  )}
                </div>
                
                <div className="flex items-center justify-between text-xs font-mono tracking-wide bg-black/40 p-2 rounded-lg border border-white/5">
                   <span className="text-secondary">Expected Resolution:</span>
                   <span className={complaint.dueDate && complaint.dueDate < Date.now() ? "text-red-400 font-bold" : "text-primary font-bold"}>
                      {formatEta(complaint.dueDate)}
                   </span>
                </div>
                
                {complaint.aiSummary && (
                  <p className="text-sm italic text-secondary border-l-2 border-primary/50 pl-3 py-1">"{complaint.aiSummary}"</p>
                )}
              </div>
            )}
          </div>

          {/* Core Info Grid */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="glass-panel p-4 flex flex-col justify-center">
              <p className="text-xs text-secondary font-bold tracking-widest uppercase mb-1">Status</p>
              <div className="flex items-center gap-2">
                 <span className={`w-2 h-2 rounded-full ${complaint.status === 'Resolved' ? 'bg-green-500' : complaint.status === 'Pending' ? 'bg-yellow-500' : 'bg-blue-500 animate-pulse'}`}></span>
                 <p className="font-bold text-white">{complaint.status}</p>
              </div>
            </div>
            <div className="glass-panel p-4 flex flex-col justify-center">
              <p className="text-xs text-secondary font-bold tracking-widest uppercase mb-1">Date</p>
              <p className="font-bold text-white">{new Date(complaint._creationTime).toLocaleDateString()}</p>
            </div>
            <div className="glass-panel p-4 col-span-2">
              <p className="text-xs text-secondary font-bold tracking-widest uppercase mb-1 flex items-center gap-2"><span>📍</span> Location</p>
              <p className="font-bold text-white mt-1">{complaint.location}</p>
            </div>
          </div>

          <div className="glass-card p-5">
            <h3 className="text-xs font-bold tracking-widest uppercase text-secondary mb-3">Description</h3>
            <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">{complaint.description}</p>
          </div>

          {/* Timeline component will style itself nicely in dark theme (we just updated it) */}
          <ComplaintTimeline complaintId={complaint._id} />

          <div className="glass-panel p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold tracking-widest uppercase text-secondary">Recent Updates</h3>
              <button
                onClick={() => setShowAllUpdates((v) => !v)}
                className="text-xs text-primary hover:text-white font-bold tracking-wider transition-colors"
              >
                {showAllUpdates ? "HIDE ALL" : "VIEW ALL"}
              </button>
            </div>

            {comments === undefined ? (
              <div className="animate-pulse flex gap-3"><div className="w-8 h-8 bg-white/10 rounded-full"></div><div className="h-8 bg-white/5 rounded flex-1"></div></div>
            ) : latestComments.length === 0 ? (
              <p className="text-sm text-secondary font-mono">No updates logged.</p>
            ) : (
              <div className="space-y-3">
                {latestComments.map((comment) => (
                  <div key={comment._id} className="bg-surface/50 rounded-xl border border-white/5 p-3">
                    <div className="flex items-center justify-between mb-2">
                       <span className="text-xs font-bold text-white">{comment.authorName}</span>
                       <span className="text-[10px] text-secondary font-mono">{new Date(comment._creationTime).toLocaleString()}</span>
                    </div>
                    <p className="text-sm text-gray-300">{comment.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {showAllUpdates && (
            <div className="mt-4">
               <CommentThread complaintId={complaint._id} isAdmin={false} />
            </div>
          )}

        </div>

        {/* Sticky footer action */}
        <div className="absolute bottom-0 w-full p-6 bg-gradient-to-t from-background via-background to-transparent z-20 pointer-events-none">
           <div className="pointer-events-auto flex justify-end">
              <button
                onClick={onOpenFullDetails}
                className="glass-button bg-primary/20 hover:bg-primary/40 text-primary border border-primary/30 px-6 py-3 shadow-glass font-bold tracking-wider text-sm w-full sm:w-auto"
              >
                Expand Full Details ↗
              </button>
           </div>
        </div>

      </aside>
    </>
  );
}
