import React, { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { toast } from "sonner";

interface AssignmentPanelProps {
  complaintId: Id<"complaints">;
  assignedTo?: Id<"users">;
  assignedToName?: string;
  assignedAt?: number;
}

export function AssignmentPanel({ complaintId, assignedTo, assignedToName, assignedAt }: AssignmentPanelProps) {
  const admins = useQuery(api.assignments.getAdminUsers) ?? [];
  const assignComplaint = useMutation(api.assignments.assignComplaint);
  const unassignComplaint = useMutation(api.assignments.unassignComplaint);
  const [isAssigning, setIsAssigning] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState("");

  const handleAssign = async () => {
    if (!selectedAdmin) { toast.error("Please select an admin"); return; }
    const admin = admins.find(a => a.userId === selectedAdmin);
    if (!admin) return;
    setIsAssigning(true);
    try {
      await assignComplaint({
        complaintId,
        assignToUserId: admin.userId as Id<"users">,
        assignToName: admin.name,
      });
      toast.success(`Assigned to ${admin.name}`);
      setSelectedAdmin("");
    } catch { toast.error("Failed to assign."); }
    finally { setIsAssigning(false); }
  };

  const handleUnassign = async () => {
    try {
      await unassignComplaint({ complaintId });
      toast.success("Assignment removed.");
    } catch { toast.error("Failed to unassign."); }
  };

  return (
    <div className="glass-card p-5 border-l-4 border-l-primary bg-primary/5">
      <h3 className="text-xs font-bold tracking-widest text-primary uppercase mb-4 flex items-center gap-2">
        <span>👤</span> Assignment
      </h3>

      {assignedTo ? (
        <div className="space-y-3">
          <div className="flex items-center gap-3 bg-surface/50 rounded-xl px-4 py-3 border border-white/10 shadow-glass">
            <div className="w-8 h-8 rounded-full bg-primary/30 text-primary flex items-center justify-center text-xs font-bold flex-shrink-0 border border-primary/50">
              {assignedToName?.[0]?.toUpperCase() ?? "?"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-white truncate">{assignedToName}</p>
              {assignedAt && (
                <p className="text-[10px] uppercase tracking-widest text-secondary mt-0.5 font-mono">Assigned {new Date(assignedAt).toLocaleDateString()}</p>
              )}
            </div>
            <span className="text-[10px] bg-green-500/20 text-green-400 border border-green-500/30 px-2 py-1 rounded-sm font-bold uppercase tracking-widest">Active</span>
          </div>
          <button
            onClick={handleUnassign}
            className="text-xs text-red-500 hover:text-red-400 font-bold tracking-widest uppercase transition-colors"
          >
            Remove assignment
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-secondary font-medium mb-3">No official assigned. Assign to a municipal officer:</p>
          <div className="flex flex-col gap-3">
            <select
              value={selectedAdmin}
              onChange={e => setSelectedAdmin(e.target.value)}
              className="w-full text-sm bg-surface border border-white/10 rounded-lg px-4 py-3 focus:outline-none focus:ring-1 focus:ring-primary text-white"
            >
              <option value="">Select official…</option>
              {admins.map(a => (
                <option key={a.userId} value={a.userId} className="bg-black">{a.name}</option>
              ))}
            </select>
            <button
              onClick={handleAssign}
              disabled={isAssigning || !selectedAdmin}
              className="w-full bg-primary hover:bg-primary-hover text-black px-4 py-3 rounded-lg text-sm font-bold shadow-glass disabled:opacity-50 transition-all uppercase tracking-widest text-center"
            >
              {isAssigning ? "…" : "Assign"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
