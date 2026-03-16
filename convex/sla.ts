import { internalMutation } from "./_generated/server";
import { v } from "convex/values";

export const notifySlaSoon = internalMutation({
  args: { complaintId: v.id("complaints") },
  handler: async (ctx, args) => {
    const complaint = await ctx.db.get(args.complaintId);
    if (!complaint?.dueDate) return;
    if (complaint.status === "Resolved") return;
    if (complaint.slaSoonNotified) return;

    const now = Date.now();
    // Only send if still within the SLA window when the job runs.
    if (complaint.dueDate - now > 24 * 60 * 60 * 1000) return;

    await ctx.db.patch(args.complaintId, { slaSoonNotified: true });

    await ctx.db.insert("notifications", {
      userId: complaint.userId,
      type: "overdue",
      title: "SLA Reminder",
      message: `Your report "${complaint.title}" is due soon. ETA: ${new Date(complaint.dueDate).toLocaleString()}.`,
      complaintId: args.complaintId,
      read: false,
    });
  },
});

export const notifySlaOverdue = internalMutation({
  args: { complaintId: v.id("complaints") },
  handler: async (ctx, args) => {
    const complaint = await ctx.db.get(args.complaintId);
    if (!complaint?.dueDate) return;
    if (complaint.status === "Resolved") return;
    if (complaint.slaOverdueNotified) return;

    const now = Date.now();
    if (complaint.dueDate > now) return;

    await ctx.db.patch(args.complaintId, { slaOverdueNotified: true });

    await ctx.db.insert("notifications", {
      userId: complaint.userId,
      type: "overdue",
      title: "SLA Overdue",
      message: `Your report "${complaint.title}" is overdue. Was due: ${new Date(complaint.dueDate).toLocaleString()}.`,
      complaintId: args.complaintId,
      read: false,
    });
  },
});

