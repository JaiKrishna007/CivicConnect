import { internalMutation } from "./_generated/server";
import { v } from "convex/values";

export const notifyAdminsNewComplaint = internalMutation({
  args: {
    complaintId: v.id("complaints"),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    const allProfiles = await ctx.db.query("userProfiles").collect();
    const admins = allProfiles.filter(p => p.role === "admin");
    for (const admin of admins) {
      await ctx.db.insert("notifications", {
        userId: admin.userId,
        type: "new_complaint",
        title: "New complaint submitted",
        message: `A new complaint was filed: "${args.title}"`,
        complaintId: args.complaintId,
        read: false,
      });
    }
  },
});

export const notifyCitizenStatusUpdate = internalMutation({
  args: {
    complaintId: v.id("complaints"),
    citizenUserId: v.id("users"),
    newStatus: v.union(
      v.literal("Pending"),
      v.literal("In Progress"),
      v.literal("Resolved")
    ),
    complaintTitle: v.string(),
  },
  handler: async (ctx, args) => {
    const emoji: Record<string, string> = {
      "Pending": "⏳",
      "In Progress": "🔄",
      "Resolved": "✅",
    };
    await ctx.db.insert("notifications", {
      userId: args.citizenUserId,
      type: "status_update",
      title: `Report ${args.newStatus}`,
      message: `Your report "${args.complaintTitle}" is now ${emoji[args.newStatus]} ${args.newStatus}`,
      complaintId: args.complaintId,
      read: false,
    });
  },
});

export const notifyAdminsNewComment = internalMutation({
  args: {
    complaintId: v.id("complaints"),
    complaintTitle: v.string(),
    authorName: v.string(),
  },
  handler: async (ctx, args) => {
    const allProfiles = await ctx.db.query("userProfiles").collect();
    const admins = allProfiles.filter(p => p.role === "admin");
    for (const admin of admins) {
      await ctx.db.insert("notifications", {
        userId: admin.userId,
        type: "new_comment",
        title: "New citizen comment",
        message: `${args.authorName} commented on "${args.complaintTitle}"`,
        complaintId: args.complaintId,
        read: false,
      });
    }
  },
});
