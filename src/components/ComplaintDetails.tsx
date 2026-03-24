import React, { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";
import { Id } from "../../convex/_generated/dataModel";
import { CommentThread } from "./CommentThread";
import { SLABadge } from "./SLABadge";
import { SatisfactionRating } from "./SatisfactionRating";
import { UpvoteButton } from "./UpvoteButton";
import { AssignmentPanel } from "./AssignmentPanel";
import { ComplaintTimeline } from "./ComplaintTimeline";

interface ComplaintDetailsProps {
  complaintId: string;
  onBack: () => void;
  isAdmin: boolean;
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

export function ComplaintDetails({ complaintId, onBack, isAdmin }: ComplaintDetailsProps) {
  const complaint = useQuery(api.complaints.getComplaintById, { complaintId: complaintId as Id<"complaints"> });
  const updateStatus = useMutation(api.complaints.updateComplaintStatus);
  const deleteComplaint = useMutation(api.complaints.deleteComplaint);
  const deleteOwnComplaint = useMutation(api.complaints.deleteOwnComplaint);
  const editComplaint = useMutation(api.complaints.editComplaint);
  const markAsSeen = useMutation(api.complaints.markAsSeen);

  const [newStatus, setNewStatus] = useState<"Pending" | "In Progress" | "Resolved">("Pending");
  const [adminNotes, setAdminNotes] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [markedSeen, setMarkedSeen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Query fetches the single complaint directly

  useEffect(() => {
    if (isAdmin && complaint && !complaint.seenByAdmin && !markedSeen) {
      setMarkedSeen(true);
      markAsSeen({ complaintId: complaintId as Id<"complaints"> }).catch(() => {});
    }
  }, [isAdmin, complaint, markedSeen, complaintId, markAsSeen]);

  useEffect(() => {
    if (complaint) {
      setNewStatus(complaint.status as "Pending" | "In Progress" | "Resolved");
      setAdminNotes(complaint.adminNotes ?? "");
      setEditTitle(complaint.title);
      setEditDescription(complaint.description);
      setEditLocation(complaint.location);
    }
  }, [complaint?._id]);

  if (complaint === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-primary"></div>
      </div>
    );
  }

  if (!complaint) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="text-center glass-panel p-10">
          <div className="text-6xl mb-6">👻</div>
          <h2 className="text-2xl font-bold text-white mb-2">Report Not Found</h2>
          <p className="text-secondary mb-8">This record may have been deleted or is inaccessible.</p>
          <button onClick={onBack} className="glass-button bg-primary/20 hover:bg-primary/40 text-primary px-8 py-3">Return to Dashboard</button>
        </div>
      </div>
    );
  }

  const handleStatusUpdate = async () => {
    setIsUpdating(true);
    try {
      await updateStatus({
        complaintId: complaintId as Id<"complaints">,
        status: newStatus,
        adminNotes: adminNotes.trim() || undefined,
      });
      toast.success("Status updated successfully.");
    } catch { toast.error("Failed to update status."); }
    finally { setIsUpdating(false); }
  };

  const handleDelete = async () => {
    if (!confirm("Delete this report permanently?")) return;
    try {
      await deleteComplaint({ complaintId: complaintId as Id<"complaints"> });
      toast.success("Report deleted.");
      onBack();
    } catch { toast.error("Failed to delete."); }
  };

  const handleDeleteOwn = async () => {
    if (!confirm("Are you sure you want to withdraw this report?")) return;
    try {
      await deleteOwnComplaint({ complaintId: complaintId as Id<"complaints"> });
      toast.success("Report withdrawn.");
      onBack();
    } catch (e: any) { toast.error(e?.message || "Failed to withdraw."); }
  };

  const handleSaveEdit = async () => {
    if (!editTitle.trim() || !editDescription.trim() || !editLocation.trim()) {
      toast.error("Fields cannot be empty."); return;
    }
    setIsSavingEdit(true);
    try {
      await editComplaint({
        complaintId: complaintId as Id<"complaints">,
        title: editTitle.trim(),
        description: editDescription.trim(),
        location: editLocation.trim(),
      });
      toast.success("Edits saved successfully.");
      setIsEditing(false);
    } catch (e: any) { toast.error(e?.message || "Failed to save."); }
    finally { setIsSavingEdit(false); }
  };

  const now = Date.now();
  const isOverdue = complaint.dueDate && complaint.dueDate < now && complaint.status !== "Resolved";

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 text-white">
      <div className="mb-6">
        <button onClick={onBack} className="flex items-center text-secondary hover:text-white font-bold tracking-wider text-sm transition-colors">
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          BACK TO HUB
        </button>
      </div>

      <div className="glass-panel border-white/5 relative overflow-hidden">
        {/* Decorative Top Gradient */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-accent to-transparent opacity-50"></div>

        {isOverdue && (
          <div className="bg-red-500/20 text-red-200 px-6 py-3 border-b border-red-500/30 flex items-center gap-3 text-sm font-bold tracking-wide">
            <span className="animate-pulse">🚨</span> SLA OVERDUE — Escalation Required
          </div>
        )}

        {/* Header Section */}
        <div className="px-6 sm:px-10 py-8 border-b border-borderDark/50 bg-black/20">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-2xl glass-card flex items-center justify-center text-3xl shadow-glass flex-shrink-0 border-white/10">
                 {complaint.category === "Pothole" ? "🕳️" : complaint.category === "Streetlight" ? "💡" : complaint.category === "Garbage" ? "🗑️" : "⚠️"}
              </div>
              <div>
                <h1 className="text-3xl font-extrabold text-white mb-2 leading-tight pr-4">{complaint.title}</h1>
                <div className="flex flex-wrap items-center gap-3 text-secondary text-sm font-medium">
                  <span className="bg-surface px-2 py-1 rounded-md border border-white/5">{complaint.category}</span>
                  <span>•</span>
                  <span>{new Date(complaint._creationTime).toLocaleDateString([], {month: 'long', day: 'numeric', year: 'numeric'})}</span>
                  {isAdmin && 'citizenName' in complaint && (
                    <><span>•</span><span className="text-primary tracking-wide">👤 {String(complaint.citizenName)}</span></>
                  )}
                </div>
              </div>
            </div>
            
            <div className="flex flex-col items-start lg:items-end gap-3 min-w-max">
              <div className="flex items-center gap-3">
                 <span className={`status-pill shadow-glass ${complaint.status === 'Resolved' ? 'bg-green-500/20 text-green-400 border-green-500/30' : complaint.status === 'Pending' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' : 'bg-blue-500/20 text-blue-400 border-blue-500/30 animate-pulse'}`}>
                   {complaint.status}
                 </span>
                 
                 {(complaint.upvoteCount ?? 0) > 0 && (
                   <span className="glass-card px-3 py-1.5 rounded-full flex items-center gap-2 text-sm font-bold text-white border-white/10">
                     👍 {complaint.upvoteCount}
                   </span>
                 )}
              </div>

              {!isAdmin && (
                <div className="text-xs font-mono">
                  {complaint.seenByAdmin ? (
                    <span className="text-green-400 border border-green-400/30 bg-green-400/10 px-2 py-1 rounded">
                      👁️ IN REVIEW
                    </span>
                  ) : (
                    <span className="text-secondary border border-white/10 bg-surface px-2 py-1 rounded text-opacity-70">
                      NOT SEEN YET
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* AI Routing Banner */}
        {(complaint.department || complaint.priority) && (
          <div className="bg-primary/5 border-b border-primary/20 px-6 sm:px-10 py-4 flex flex-wrap items-center gap-4 shadow-[inset_0_2px_15px_rgba(59,130,246,0.05)]">
            <span className="text-xs font-black text-primary tracking-widest uppercase">🤖 AI Routing</span>
            {complaint.department && (
              <span className="flex items-center gap-2 text-sm font-bold text-gray-200">
                <span>{DEPT_ICONS[complaint.department] ?? "🏛️"}</span>
                {complaint.department}
              </span>
            )}
            {complaint.priority && (
              <span className={`px-3 py-1 rounded-sm text-xs font-bold uppercase tracking-widest border ${PRIORITY_COLORS[complaint.priority]}`}>
                {complaint.priority}
              </span>
            )}
            {complaint.aiSummary && (
              <span className="text-xs text-secondary italic border-l border-white/10 pl-3 hidden md:block">"{complaint.aiSummary}"</span>
            )}
          </div>
        )}

        {/* Main Content Body */}
        <div className="p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-10">
            
            {/* Left Column */}
            <div className="space-y-8">
              
              {/* Actions / Edits */}
              {!isAdmin && (
                <div className="flex flex-wrap gap-4">
                  <UpvoteButton complaintId={complaintId as Id<"complaints">} upvoteCount={complaint.upvoteCount ?? 0} />
                  
                  {complaint.status === "Pending" && !isEditing && (
                     <>
                        <button onClick={() => setIsEditing(true)} className="glass-button text-xs font-bold uppercase tracking-widest">
                           Edit Details
                        </button>
                        <button onClick={handleDeleteOwn} className="glass-button text-red-400 hover:text-red-300 hover:border-red-500/30 text-xs font-bold uppercase tracking-widest">
                           Withdraw
                        </button>
                     </>
                  )}
                </div>
              )}

              {isEditing ? (
                <div className="glass-card p-6 border-primary/30 shadow-[0_0_20px_rgba(59,130,246,0.1)]">
                  <h3 className="text-sm font-bold tracking-widest text-primary uppercase mb-5">✏️ Editing Mode</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-secondary uppercase tracking-widest mb-2">Title</label>
                      <input value={editTitle} onChange={e => setEditTitle(e.target.value)} className="w-full bg-surface border border-white/10 rounded-lg px-4 py-3 text-sm focus:border-primary outline-none text-white" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-secondary uppercase tracking-widest mb-2">Description</label>
                      <textarea value={editDescription} onChange={e => setEditDescription(e.target.value)} rows={4} className="w-full bg-surface border border-white/10 rounded-lg px-4 py-3 text-sm focus:border-primary outline-none text-white custom-scrollbar" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-secondary uppercase tracking-widest mb-2">Location</label>
                      <input value={editLocation} onChange={e => setEditLocation(e.target.value)} className="w-full bg-surface border border-white/10 rounded-lg px-4 py-3 text-sm focus:border-primary outline-none text-white" />
                    </div>
                    <div className="flex gap-3 pt-2">
                      <button onClick={handleSaveEdit} disabled={isSavingEdit} className="bg-primary hover:bg-primary-hover shadow-glass text-black px-6 py-2.5 rounded-lg text-sm font-bold transition-all disabled:opacity-50">
                        {isSavingEdit ? "Saving..." : "Save Changes"}
                      </button>
                      <button onClick={() => setIsEditing(false)} className="glass-button px-6 py-2.5 rounded-lg text-sm font-bold">Cancel</button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-8">
                   <div>
                     <h3 className="text-xs font-bold tracking-widest uppercase text-secondary mb-3 flex items-center gap-2"><span>📝</span> Full Description</h3>
                     <p className="text-gray-300 leading-relaxed text-[15px] whitespace-pre-wrap bg-surface/30 p-5 rounded-xl border border-white/5">{complaint.description}</p>
                   </div>
                   
                   <div>
                     <h3 className="text-xs font-bold tracking-widest uppercase text-secondary mb-3 flex items-center gap-2"><span>📍</span> Map Location</h3>
                     <div className="glass-card p-4 rounded-xl flex items-center gap-4">
                        <div className="w-12 h-12 bg-surface rounded-full flex items-center justify-center flex-shrink-0 animate-pulse border border-white/10">📍</div>
                        <div>
                           <p className="text-white font-medium">{complaint.location}</p>
                           {complaint.lat && complaint.lng && <p className="text-xs font-mono text-secondary mt-1">{complaint.lat.toFixed(6)}, {complaint.lng.toFixed(6)}</p>}
                        </div>
                     </div>
                   </div>
                </div>
              )}

              {/* Official Notes */}
              {complaint.adminNotes && !isEditing && (
                <div className="glass-card p-5 border-l-4 border-l-primary bg-primary/5">
                  <h3 className="text-xs font-bold tracking-widest uppercase text-primary mb-3 flex items-center gap-2"><span>👨‍💼</span> Official Update</h3>
                  <p className="text-gray-300 italic">"{complaint.adminNotes}"</p>
                </div>
              )}

              {/* Satisfaction Module */}
              {!isAdmin && complaint.status === "Resolved" && !isEditing && (
                <div className="mt-8 border-t border-white/10 pt-8">
                   <SatisfactionRating complaintId={complaintId} existingRating={complaint.satisfactionRating} existingFeedback={complaint.satisfactionFeedback} ratedAt={complaint.ratedAt} />
                </div>
              )}

              {/* Discussion Thread */}
              <div className="mt-10 border-t border-white/10 pt-10">
                 <h3 className="text-xl font-bold text-white mb-6">Discussion Thread</h3>
                 <CommentThread complaintId={complaintId} isAdmin={isAdmin} />
              </div>

            </div>

            {/* Right Column (Sidebar) */}
            <div className="space-y-8 lg:pl-10 lg:border-l border-white/10">

              {/* Admin Actions */}
              {isAdmin && (
                <div className="space-y-6">
                  <AssignmentPanel complaintId={complaintId as Id<"complaints">} assignedTo={'assignedTo' in complaint ? complaint.assignedTo as Id<"users"> | undefined : undefined} assignedToName={'assignedToName' in complaint ? complaint.assignedToName as string | undefined : undefined} assignedAt={'assignedAt' in complaint ? complaint.assignedAt as number | undefined : undefined} />
                  
                  <div className="glass-card p-6">
                     <h3 className="text-xs font-bold tracking-widest uppercase text-secondary mb-5">Admin Controls</h3>
                     
                     <div className="space-y-5">
                       <div>
                         <label className="text-[10px] font-bold tracking-widest uppercase text-secondary mb-2 block">Set Status</label>
                         <select value={newStatus} onChange={e => setNewStatus(e.target.value as typeof newStatus)} className="w-full bg-surface border border-white/10 rounded-lg px-4 py-3 text-sm text-white focus:border-primary outline-none">
                           <option value="Pending">Pending</option>
                           <option value="In Progress">In Progress</option>
                           <option value="Resolved">Resolved</option>
                         </select>
                       </div>
                       
                       <div>
                         <label className="text-[10px] font-bold tracking-widest uppercase text-secondary mb-2 block">Resolution Notes</label>
                         <textarea value={adminNotes} onChange={e => setAdminNotes(e.target.value)} rows={3} className="w-full bg-surface border border-white/10 rounded-lg px-4 py-3 text-sm text-white focus:border-primary outline-none resize-none custom-scrollbar" placeholder="Visible to the user..."></textarea>
                       </div>

                       <div className="flex flex-col gap-3 pt-2">
                         <button onClick={handleStatusUpdate} disabled={isUpdating} className="w-full bg-primary hover:bg-primary-hover shadow-glass text-black py-3 rounded-lg text-sm font-bold transition-all disabled:opacity-50">
                            {isUpdating ? "Updating..." : "Commit Changes"}
                         </button>
                         <button onClick={handleDelete} className="w-full glass-button text-red-400 hover:text-red-300 border-red-500/30 hover:bg-red-500/10 py-3 rounded-lg text-sm font-bold transition-all">
                            Delete Record
                         </button>
                       </div>
                     </div>
                  </div>
                </div>
              )}

              {/* Photo Evidence */}
              {complaint.imageUrl && (
                <div>
                  <h3 className="text-xs font-bold tracking-widest uppercase text-secondary mb-4 flex items-center gap-2"><span>📸</span> Evidence</h3>
                  <div className="rounded-xl overflow-hidden glass-card p-1 border-white/10 shadow-glass group max-h-[300px]">
                     <img src={complaint.imageUrl} alt="Evidence" className="w-full h-full object-cover rounded-lg group-hover:scale-105 transition-transform duration-500 cursor-pointer" />
                  </div>
                </div>
              )}

              <ComplaintTimeline complaintId={complaintId} />

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
