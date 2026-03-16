import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const toggleUpvote = mutation({
  args: { complaintId: v.id("complaints") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const existing = await ctx.db
      .query("upvotes")
      .withIndex("by_user_and_complaint", (q) =>
        q.eq("userId", userId).eq("complaintId", args.complaintId)
      )
      .unique();

    const complaint = await ctx.db.get(args.complaintId);
    if (!complaint) throw new Error("Complaint not found");

    if (existing) {
      await ctx.db.delete(existing._id);
      await ctx.db.patch(args.complaintId, {
        upvoteCount: Math.max(0, (complaint.upvoteCount ?? 0) - 1),
      });
      return { upvoted: false };
    } else {
      await ctx.db.insert("upvotes", { complaintId: args.complaintId, userId });
      await ctx.db.patch(args.complaintId, {
        upvoteCount: (complaint.upvoteCount ?? 0) + 1,
      });
      return { upvoted: true };
    }
  },
});

export const getMyUpvotes = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const upvotes = await ctx.db
      .query("upvotes")
      .withIndex("by_user_and_complaint", (q) => q.eq("userId", userId))
      .collect();
    return upvotes.map(u => u.complaintId);
  },
});

export const getPublicComplaints = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const complaints = await ctx.db
      .query("complaints")
      .filter((q) => q.neq(q.field("status"), "Resolved"))
      .order("desc")
      .take(50);

    return complaints
      .sort((a, b) => (b.upvoteCount ?? 0) - (a.upvoteCount ?? 0))
      .map(c => ({
        _id: c._id,
        title: c.title,
        category: c.category,
        location: c.location,
        status: c.status,
        priority: c.priority,
        department: c.department,
        upvoteCount: c.upvoteCount ?? 0,
        _creationTime: c._creationTime,
        userId: c.userId,
      }));
  },
});
