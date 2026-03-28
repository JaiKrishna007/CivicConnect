import React, { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { toast } from "sonner";

interface CommentThreadProps {
  complaintId: string;
  isAdmin: boolean;
}

export function CommentThread({ complaintId, isAdmin }: CommentThreadProps) {
  const comments = useQuery(api.complaints.getComments, {
    complaintId: complaintId as Id<"complaints">,
  });
  const addComment = useMutation(api.complaints.addComment);
  const deleteComment = useMutation(api.complaints.deleteComment);
  const [message, setMessage] = useState("");
  const [isPosting, setIsPosting] = useState(false);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setIsPosting(true);
    try {
      await addComment({
        complaintId: complaintId as Id<"complaints">,
        message: message.trim(),
      });
      setMessage("");
      toast.success("Comment posted!");
    } catch (err) {
      toast.error("Failed to post comment.");
    } finally {
      setIsPosting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    try {
      await deleteComment({ commentId: commentId as Id<"complaintComments"> });
      toast.success("Comment deleted.");
    } catch {
      toast.error("Failed to delete comment.");
    }
  };

  return (
    <div className="glass-card p-6 border-white/5 bg-black/20">
      <h3 className="text-xs font-bold tracking-widest text-secondary uppercase mb-5 flex items-center gap-2">
        <span>💬</span> Updates & Comments
        {comments && comments.length > 0 && (
          <span className="text-primary">({comments.length})</span>
        )}
      </h3>

      {/* Comment list */}
      <div className="space-y-4 mb-6 max-h-80 overflow-y-auto px-1 custom-scrollbar">
        {comments === undefined ? (
          <div className="flex justify-center py-6">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
          </div>
        ) : comments.length === 0 ? (
          <p className="text-sm text-secondary text-center py-6 italic">No comments yet. Be the first to add an update.</p>
        ) : (
          comments.map((comment) => (
            <div
              key={comment._id}
              className={`flex gap-4 p-4 rounded-2xl ${
                comment.authorRole === "admin"
                  ? "bg-primary/10 border border-primary/20 shadow-[0_0_15px_rgba(59,130,246,0.05)]"
                  : "bg-surface/50 border border-white/5"
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0 shadow-glass border ${
                comment.authorRole === "admin"
                  ? "bg-primary text-black border-primary/50"
                  : "bg-surface text-secondary border-white/10"
              }`}>
                {comment.authorName.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-sm font-bold text-white">{comment.authorName}</span>
                  {comment.authorRole === "admin" && (
                    <span className="text-[10px] bg-primary/20 text-primary border border-primary/30 px-2 py-0.5 rounded-sm font-bold tracking-widest uppercase">
                      🏛️ Official
                    </span>
                  )}
                  <span className="text-[10px] text-gray-500 ml-auto font-mono">
                    {new Date(comment._creationTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                  </span>
                </div>
                <p className={`text-[15px] leading-relaxed break-words ${comment.authorRole === 'admin' ? 'text-blue-100' : 'text-gray-300'}`}>{comment.message}</p>
              </div>
              {isAdmin && (
                <button
                  onClick={() => handleDelete(comment._id)}
                  className="text-gray-500 hover:text-red-500 transition-colors flex-shrink-0 self-start mt-1 p-1"
                  title="Delete comment"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {/* Post comment */}
      <form onSubmit={handlePost} className="flex gap-3">
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={isAdmin ? "Add an official update..." : "Publish a comment..."}
          className="flex-1 px-4 py-3 text-sm bg-surface border border-white/10 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-white transition-all shadow-inner"
          maxLength={500}
        />
        <button
          type="submit"
          disabled={isPosting || !message.trim()}
          className="px-6 py-3 bg-primary text-black text-sm rounded-xl hover:bg-primary-hover disabled:opacity-50 transition-shadow font-bold shadow-[0_0_20px_rgba(59,130,246,0.2)] tracking-wider uppercase disabled:shadow-none"
        >
          {isPosting ? "..." : "Post"}
        </button>
      </form>
    </div>
  );
}
