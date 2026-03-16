import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const getAdminUsers = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (!profile || profile.role !== "admin") return [];

    const adminProfiles = await ctx.db
      .query("userProfiles")
      .filter((q) => q.eq(q.field("role"), "admin"))
      .collect();

    return adminProfiles.map(p => ({ userId: p.userId, name: p.name }));
  },
});

export const assignComplaint = mutation({
  args: {
    complaintId: v.id("complaints"),
    assignToUserId: v.id("users"),
    assignToName: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (!profile || profile.role !== "admin") throw new Error("Unauthorized");

    const complaint = await ctx.db.get(args.complaintId);
    if (!complaint) throw new Error("Complaint not found");

    await ctx.db.patch(args.complaintId, {
      assignedTo: args.assignToUserId,
      assignedToName: args.assignToName,
      assignedAt: Date.now(),
    });

    await ctx.db.insert("complaintTimeline", {
      complaintId: args.complaintId,
      eventType: "assigned",
      actorRole: "admin",
      actorName: profile.name,
      message: `Assigned to ${args.assignToName}.`,
    });

    // Notify the assigned admin
    if (args.assignToUserId !== userId) {
      await ctx.db.insert("notifications", {
        userId: args.assignToUserId,
        type: "assigned",
        title: "Complaint assigned to you",
        message: `"${complaint.title}" has been assigned to you by ${profile.name}`,
        complaintId: args.complaintId,
        read: false,
      });
    }
  },
});

export const unassignComplaint = mutation({
  args: { complaintId: v.id("complaints") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (!profile || profile.role !== "admin") throw new Error("Unauthorized");

    await ctx.db.patch(args.complaintId, {
      assignedTo: undefined,
      assignedToName: undefined,
      assignedAt: undefined,
    });

    await ctx.db.insert("complaintTimeline", {
      complaintId: args.complaintId,
      eventType: "unassigned",
      actorRole: "admin",
      actorName: profile.name,
      message: `Unassigned from ${profile.name}'s team.`,
    });
  },
});

export const getMyAssignedComplaints = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (!profile || profile.role !== "admin") return [];

    const complaints = await ctx.db
      .query("complaints")
      .withIndex("by_assigned", (q) => q.eq("assignedTo", userId))
      .filter((q) => q.neq(q.field("status"), "Resolved"))
      .order("desc")
      .collect();

    return Promise.all(
      complaints.map(async (c) => {
        const userProfile = await ctx.db
          .query("userProfiles")
          .withIndex("by_user", (q) => q.eq("userId", c.userId))
          .unique();
        return {
          ...c,
          citizenName: userProfile?.name ?? "Unknown",
        };
      })
    );
  },
});
