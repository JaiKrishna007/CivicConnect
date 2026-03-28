import React, { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { toast } from "sonner";

interface UpvoteButtonProps {
  complaintId: Id<"complaints">;
  upvoteCount: number;
}

export function UpvoteButton({ complaintId, upvoteCount }: UpvoteButtonProps) {
  const myUpvotes = useQuery(api.upvotes.getMyUpvotes) ?? [];
  const toggleUpvote = useMutation(api.upvotes.toggleUpvote);
  const [isLoading, setIsLoading] = useState(false);

  const hasUpvoted = myUpvotes.includes(complaintId);

  const handleUpvote = async () => {
    setIsLoading(true);
    try {
      const result = await toggleUpvote({ complaintId });
      if (result.upvoted) {
        toast.success("👍 You supported this complaint!");
      } else {
        toast.success("Removed your support.");
      }
    } catch {
      toast.error("Failed to update vote.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`rounded-lg p-4 border ${hasUpvoted ? "bg-blue-50 border-blue-300" : "bg-gray-50 border-gray-200"}`}>
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            👍 Community Support
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            {upvoteCount > 0
              ? `${upvoteCount} citizen${upvoteCount !== 1 ? "s" : ""} support this complaint`
              : "Be the first to support this complaint"}
          </p>
        </div>
        <button
          onClick={handleUpvote}
          disabled={isLoading}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
            hasUpvoted
              ? "bg-blue-600 text-white hover:bg-blue-700"
              : "bg-white border border-gray-300 text-gray-700 hover:border-blue-400 hover:text-blue-600"
          } disabled:opacity-50`}
        >
          {isLoading ? (
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent" />
          ) : (
            <svg className="w-4 h-4" fill={hasUpvoted ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
            </svg>
          )}
          {hasUpvoted ? "Supported" : "Support"}
          {upvoteCount > 0 && <span className={`text-xs px-1.5 py-0.5 rounded-full ${hasUpvoted ? "bg-blue-500" : "bg-gray-100 text-gray-600"}`}>{upvoteCount}</span>}
        </button>
      </div>
    </div>
  );
}
