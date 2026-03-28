import React from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";

interface ComplaintTimelineProps {
  complaintId: string;
}

const EVENT_ICONS: Record<string, string> = {
  created: "📝",
  routing: "🤖",
  seen: "👁️",
  assigned: "👤",
  unassigned: "🔁",
  status_updated: "✅",
};

export function ComplaintTimeline({ complaintId }: ComplaintTimelineProps) {
  const timeline = useQuery(api.complaints.getComplaintTimeline, {
    complaintId: complaintId as Id<"complaints">,
  });

  if (timeline === undefined) {
    return (
      <div className="glass-panel p-6 animate-pulse">
        <div className="h-6 w-32 bg-white/10 rounded mb-6"></div>
        <div className="space-y-6">
           <div className="flex gap-4"><div className="w-8 h-8 rounded-full bg-white/10" /><div className="h-10 flex-1 bg-white/5 rounded" /></div>
           <div className="flex gap-4"><div className="w-8 h-8 rounded-full bg-white/10" /><div className="h-10 w-2/3 bg-white/5 rounded" /></div>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-panel p-6 sm:p-8 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-[80px] pointer-events-none"></div>

      <h3 className="text-xl font-bold text-white mb-8 flex items-center gap-3">
         <span className="p-2 glass-button rounded-xl text-primary border border-primary/20 bg-primary/10">⏱️</span> 
         Activity Timeline
      </h3>

      {timeline.length === 0 ? (
        <div className="text-center py-10 opacity-60">
           <span className="text-4xl mb-4 block">👻</span>
           <p className="font-semibold text-white tracking-wide">No activity yet</p>
        </div>
      ) : (
        <div className="relative pl-4 space-y-8">
          {/* Vertical Track connecting steps */}
          <div className="absolute left-[27px] top-4 bottom-4 w-0.5 bg-gradient-to-b from-primary via-white/20 to-transparent"></div>

          {timeline
            .slice()
            .reverse()
            .map((e, index) => {
              const isFirst = index === 0;
              return (
                <div key={e._id} className="relative flex items-start gap-6 group">
                  {/* Icon / Node */}
                  <div className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-xl border-2 transition-all duration-300 ${
                     isFirst ? 'bg-primary border-surface shadow-[0_0_15px_rgba(59,130,246,0.6)]' : 'bg-surface border-borderDark group-hover:border-primary/50'
                  }`}>
                    {EVENT_ICONS[e.eventType] ?? "📌"}
                  </div>

                  {/* Content Card */}
                  <div className="flex-1 min-w-0 glass-card p-4 hover:bg-white/5 transition-colors border border-white/5 group-hover:border-white/10 relative overflow-hidden">
                    {/* Subtle glow for the latest event */}
                    {isFirst && <div className="absolute -inset-1 bg-gradient-to-r from-primary/10 to-transparent blur-xl pointer-events-none"></div>}
                    
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2 relative z-10">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-bold tracking-widest uppercase ${isFirst ? 'text-primary' : 'text-secondary'}`}>
                          {e.eventType.replace('_', ' ')}
                        </span>
                        {e.actorName && (
                          <>
                            <span className="text-borderDark">•</span>
                            <span className="text-xs text-secondary italic">by {e.actorName}</span>
                          </>
                        )}
                      </div>
                      <span className="text-[10px] text-gray-500 font-mono tracking-wider tabular-nums">
                        {new Date(e._creationTime).toLocaleString([], {
                           year: 'numeric', month: 'short', day: 'numeric',
                           hour: '2-digit', minute: '2-digit'
                        })}
                      </span>
                    </div>

                    <p className={`text-sm relative z-10 ${isFirst ? 'text-white font-medium' : 'text-gray-400'}`}>
                       {e.message}
                    </p>
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}
