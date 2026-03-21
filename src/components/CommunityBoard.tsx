import React from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { toast } from "sonner";
import { useState } from "react";

interface CommunityBoardProps {
  onSelectComplaint: (id: string) => void;
}

const CATEGORY_ICONS: Record<string, string> = {
  Pothole: "🕳️",
  Garbage: "🗑️",
  Streetlight: "💡",
  "Water Leak": "💧",
  Other: "⚠️",
};

const PRIORITY_COLORS: Record<string, string> = {
  Low: "bg-gray-100 text-gray-600",
  Medium: "bg-yellow-100 text-yellow-700",
  High: "bg-orange-100 text-orange-700",
  Critical: "bg-red-100 text-red-700",
};

export function CommunityBoard({ onSelectComplaint }: CommunityBoardProps) {
  const complaints = useQuery(api.upvotes.getPublicComplaints) ?? [];
  const myUpvotes = useQuery(api.upvotes.getMyUpvotes) ?? [];
  const toggleUpvote = useMutation(api.upvotes.toggleUpvote);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState("all");

  const handleUpvote = async (e: React.MouseEvent, complaintId: Id<"complaints">) => {
    e.stopPropagation();
    setLoadingId(complaintId);
    try {
      const result = await toggleUpvote({ complaintId });
      toast.success(result.upvoted ? "👍 Supported!" : "Removed support.");
    } catch {
      toast.error("Failed to update vote.");
    } finally {
      setLoadingId(null);
    }
  };

  const filtered = categoryFilter === "all"
    ? complaints
    : complaints.filter(c => c.category === categoryFilter);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <span>🏘️</span> Community Board
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Upvote existing complaints to signal urgency. Most-supported issues get priority attention.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap gap-2">
        {["all", "Pothole", "Garbage", "Streetlight", "Water Leak", "Other"].map(cat => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              categoryFilter === cat
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {cat === "all" ? "All" : `${CATEGORY_ICONS[cat]} ${cat}`}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="text-5xl mb-4">🏘️</div>
          <p className="text-gray-600 font-semibold">No open complaints yet</p>
          <p className="text-gray-400 text-sm mt-1">Be the first to report an issue in your community!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((complaint, index) => {
            const hasUpvoted = myUpvotes.includes(complaint._id);
            const isLoading = loadingId === complaint._id;
            return (
              <div
                key={complaint._id}
                onClick={() => onSelectComplaint(complaint._id)}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 hover:shadow-md hover:border-blue-200 transition-all cursor-pointer"
              >
                <div className="flex items-start gap-4">
                  {/* Rank */}
                  <div className="flex-shrink-0 w-8 text-center">
                    {index < 3 ? (
                      <span className="text-xl">{["🥇", "🥈", "🥉"][index]}</span>
                    ) : (
                      <span className="text-sm font-bold text-gray-400">#{index + 1}</span>
                    )}
                  </div>

                  {/* Upvote */}
                  <button
                    onClick={(e) => handleUpvote(e, complaint._id)}
                    disabled={isLoading}
                    className={`flex-shrink-0 flex flex-col items-center gap-0.5 px-3 py-2 rounded-lg border transition-all ${
                      hasUpvoted
                        ? "bg-blue-600 border-blue-600 text-white"
                        : "bg-white border-gray-200 text-gray-500 hover:border-blue-400 hover:text-blue-600"
                    } disabled:opacity-50`}
                  >
                    {isLoading ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent" />
                    ) : (
                      <svg className="w-4 h-4" fill={hasUpvoted ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                      </svg>
                    )}
                    <span className="text-xs font-bold">{complaint.upvoteCount}</span>
                  </button>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <h3 className="text-sm font-semibold text-gray-900">{complaint.title}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${
                        complaint.status === "In Progress" ? "bg-blue-100 text-blue-700" : "bg-yellow-100 text-yellow-700"
                      }`}>
                        {complaint.status === "In Progress" ? "🔄" : "⏳"} {complaint.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span className="text-xs text-gray-500">{CATEGORY_ICONS[complaint.category]} {complaint.category}</span>
                      <span className="text-gray-300">•</span>
                      <span className="text-xs text-gray-500 truncate max-w-[200px]">📍 {complaint.location}</span>
                      {complaint.priority && (
                        <>
                          <span className="text-gray-300">•</span>
                          <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${PRIORITY_COLORS[complaint.priority]}`}>
                            {complaint.priority}
                          </span>
                        </>
                      )}
                    </div>
                    {complaint.department && (
                      <span className="text-xs text-purple-600 mt-1 inline-block">🤖 {complaint.department}</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
