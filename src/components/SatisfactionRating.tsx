import React, { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { toast } from "sonner";

interface SatisfactionRatingProps {
  complaintId: string;
  existingRating?: number;
  existingFeedback?: string;
  ratedAt?: number;
}

const LABELS: Record<number, string> = {
  1: "Very Dissatisfied",
  2: "Dissatisfied",
  3: "Neutral",
  4: "Satisfied",
  5: "Very Satisfied",
};

const LABEL_COLORS: Record<number, string> = {
  1: "text-red-500",
  2: "text-orange-500",
  3: "text-yellow-500",
  4: "text-blue-500",
  5: "text-green-500",
};

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg className={`w-8 h-8 transition-colors ${filled ? "text-yellow-400" : "text-gray-200"}`} fill="currentColor" viewBox="0 0 20 20">
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
  );
}

export function SatisfactionRating({ complaintId, existingRating, existingFeedback, ratedAt }: SatisfactionRatingProps) {
  const [hovered, setHovered] = useState(0);
  const [selected, setSelected] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submitRating = useMutation(api.complaints.submitSatisfactionRating);

  if (existingRating !== undefined) {
    return (
      <div className="bg-green-50 rounded-lg p-4 border border-green-200">
        <h3 className="text-sm font-semibold text-gray-700 mb-2">⭐ Your Rating</h3>
        <div className="flex items-center gap-1 mb-1">
          {[1, 2, 3, 4, 5].map(s => (
            <svg key={s} className={`w-6 h-6 ${s <= existingRating ? "text-yellow-400" : "text-gray-200"}`} fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          ))}
          <span className={`ml-2 text-sm font-semibold ${LABEL_COLORS[existingRating]}`}>{LABELS[existingRating]}</span>
        </div>
        {existingFeedback && <p className="text-sm text-gray-600 italic mt-1">"{existingFeedback}"</p>}
        {ratedAt && <p className="text-xs text-gray-400 mt-1">Rated on {new Date(ratedAt).toLocaleDateString()}</p>}
      </div>
    );
  }

  const handleSubmit = async () => {
    if (!selected) { toast.error("Please select a rating"); return; }
    setSubmitting(true);
    try {
      await submitRating({
        complaintId: complaintId as Id<"complaints">,
        rating: selected,
        feedback: feedback.trim() || undefined,
      });
      toast.success("Thank you for your feedback! ⭐");
    } catch (e: any) {
      toast.error(e?.message || "Failed to submit rating");
    } finally {
      setSubmitting(false);
    }
  };

  const active = hovered || selected;

  return (
    <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
      <h3 className="text-sm font-semibold text-gray-700 mb-1">⭐ Rate the Resolution</h3>
      <p className="text-xs text-gray-500 mb-3">How satisfied are you with how this was handled?</p>
      <div className="flex items-center gap-1 mb-2">
        {[1, 2, 3, 4, 5].map(s => (
          <button
            key={s}
            type="button"
            onMouseEnter={() => setHovered(s)}
            onMouseLeave={() => setHovered(0)}
            onClick={() => setSelected(s)}
            className="transition-transform hover:scale-110"
          >
            <StarIcon filled={s <= active} />
          </button>
        ))}
        {active > 0 && (
          <span className={`ml-2 text-sm font-semibold ${LABEL_COLORS[active]}`}>{LABELS[active]}</span>
        )}
      </div>
      {selected > 0 && (
        <div className="mt-3 space-y-2">
          <textarea
            value={feedback}
            onChange={e => setFeedback(e.target.value)}
            placeholder="Optional: Share more details about your experience..."
            rows={2}
            maxLength={300}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 resize-none"
          />
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full bg-yellow-500 hover:bg-yellow-600 text-white text-sm font-semibold py-2 rounded-lg transition-colors disabled:opacity-50"
          >
            {submitting ? "Submitting…" : "Submit Rating"}
          </button>
        </div>
      )}
    </div>
  );
}
