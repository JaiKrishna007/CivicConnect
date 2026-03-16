import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";

const SLA_HOURS: Record<string, number> = {
  Critical: 24,
  High: 72,
  Medium: 168,
  Low: 336,
};

export const submitComplaint = mutation({
  args: {
    title: v.string(),
    description: v.string(),
    category: v.union(
      v.literal("Pothole"),
      v.literal("Garbage"),
      v.literal("Streetlight"),
      v.literal("Water Leak"),
      v.literal("Other")
    ),
    imageId: v.optional(v.id("_storage")),
    location: v.string(),
    lat: v.optional(v.number()),
    lng: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    const complaintId = await ctx.db.insert("complaints", {
      userId,
      title: args.title,
      description: args.description,
      category: args.category,
      imageId: args.imageId,
      location: args.location,
      lat: args.lat,
      lng: args.lng,
      status: "Pending",
      aiRoutingDone: false,
      upvoteCount: 0,
      slaSoonNotified: false,
      slaOverdueNotified: false,
    });

    await ctx.db.insert("complaintTimeline", {
      complaintId,
      eventType: "created",
      actorRole: "citizen",
      actorName: profile?.name ?? "Citizen",
      message: `Complaint submitted: "${args.title}"`,
      toStatus: "Pending",
    });

    await ctx.scheduler.runAfter(0, internal.aiRouting.routeComplaint, {
      complaintId,
      title: args.title,
      description: args.description,
      category: args.category,
      location: args.location,
    });

    // Notify admins of new complaint
    await ctx.scheduler.runAfter(0, internal.notificationsInternal.notifyAdminsNewComplaint, {
      complaintId,
      title: args.title,
    });

    return complaintId;
  },
});

export const editComplaint = mutation({
  args: {
    complaintId: v.id("complaints"),
    title: v.string(),
    description: v.string(),
    location: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const complaint = await ctx.db.get(args.complaintId);
    if (!complaint) throw new Error("Complaint not found");
    if (complaint.userId !== userId) throw new Error("Unauthorized");
    if (complaint.status !== "Pending") throw new Error("Can only edit pending complaints");

    await ctx.db.patch(args.complaintId, {
      title: args.title,
      description: args.description,
      location: args.location,
    });
  },
});

export const deleteOwnComplaint = mutation({
  args: { complaintId: v.id("complaints") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const complaint = await ctx.db.get(args.complaintId);
    if (!complaint) throw new Error("Complaint not found");
    if (complaint.userId !== userId) throw new Error("Unauthorized");
    if (complaint.status !== "Pending") throw new Error("Can only delete pending complaints");

    const comments = await ctx.db
      .query("complaintComments")
      .withIndex("by_complaint", (q) => q.eq("complaintId", args.complaintId))
      .collect();
    for (const c of comments) await ctx.db.delete(c._id);

    const upvotes = await ctx.db
      .query("upvotes")
      .withIndex("by_complaint", (q) => q.eq("complaintId", args.complaintId))
      .collect();
    for (const u of upvotes) await ctx.db.delete(u._id);

    await ctx.db.delete(args.complaintId);
  },
});

export const getUserComplaints = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const complaints = await ctx.db
      .query("complaints")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();

    return Promise.all(
      complaints.map(async (complaint) => ({
        ...complaint,
        imageUrl: complaint.imageId ? await ctx.storage.getUrl(complaint.imageId) : null,
      }))
    );
  },
});

export const getAllComplaints = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    // This query is used in multiple places (including the citizen "view details" page).
    // Returning an empty list for non-admin users prevents the client from crashing due
    // to an unhandled Convex authorization error.
    if (!profile || profile.role !== "admin") return [];

    const complaints = await ctx.db.query("complaints").order("desc").collect();

    return Promise.all(
      complaints.map(async (complaint) => {
        const user = await ctx.db.get(complaint.userId);
        const userProfile = await ctx.db
          .query("userProfiles")
          .withIndex("by_user", (q) => q.eq("userId", complaint.userId))
          .unique();

        return {
          ...complaint,
          imageUrl: complaint.imageId ? await ctx.storage.getUrl(complaint.imageId) : null,
          citizenName: userProfile?.name || user?.email || "Unknown",
        };
      })
    );
  },
});

export const getComplaintById = query({
  args: { complaintId: v.id("complaints") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const complaint = await ctx.db.get(args.complaintId);
    if (!complaint) return null;

    const user = await ctx.db.get(complaint.userId);
    const userProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", complaint.userId))
      .unique();

    return {
      ...complaint,
      imageUrl: complaint.imageId ? await ctx.storage.getUrl(complaint.imageId) : null,
      citizenName: userProfile?.name || user?.email || "Unknown",
    };
  },
});
export const getMapComplaints = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (!profile || profile.role !== "admin") return [];

    const complaints = await ctx.db.query("complaints").collect();
    return complaints
      .filter(c => c.lat !== undefined && c.lng !== undefined)
      .map(c => ({
        _id: c._id,
        title: c.title,
        category: c.category,
        status: c.status,
        priority: c.priority,
        location: c.location,
        lat: c.lat!,
        lng: c.lng!,
        department: c.department,
        _creationTime: c._creationTime,
      }));
  },
});

export const markAsSeen = mutation({
  args: { complaintId: v.id("complaints") },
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

    if (!complaint.seenByAdmin) {
      await ctx.db.patch(args.complaintId, {
        seenByAdmin: true,
        seenAt: Date.now(),
        seenByAdminName: profile.name,
      });

      await ctx.db.insert("complaintTimeline", {
        complaintId: args.complaintId,
        eventType: "seen",
        actorRole: "admin",
        actorName: profile.name,
        message: `Seen by ${profile.name}`,
      });
    }
  },
});

export const updateComplaintStatus = mutation({
  args: {
    complaintId: v.id("complaints"),
    status: v.union(
      v.literal("Pending"),
      v.literal("In Progress"),
      v.literal("Resolved")
    ),
    adminNotes: v.optional(v.string()),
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

    const previousStatus = complaint.status;
    await ctx.db.patch(args.complaintId, {
      status: args.status,
      adminNotes: args.adminNotes,
    });

    await ctx.db.insert("complaintTimeline", {
      complaintId: args.complaintId,
      eventType: "status_updated",
      actorRole: "admin",
      actorName: profile.name,
      message: args.adminNotes
        ? `Status updated to ${args.status}. Official notes added.`
        : `Status updated to ${args.status}.`,
      fromStatus: previousStatus,
      toStatus: args.status,
    });

    // In-app notification to citizen
    await ctx.scheduler.runAfter(0, internal.notificationsInternal.notifyCitizenStatusUpdate, {
      complaintId: args.complaintId,
      citizenUserId: complaint.userId,
      newStatus: args.status,
      complaintTitle: complaint.title,
    });

    // Email notification
    await ctx.scheduler.runAfter(0, internal.notifications.sendStatusUpdateEmail, {
      complaintId: args.complaintId,
      newStatus: args.status,
      adminNotes: args.adminNotes,
    });
  },
});

export const deleteComplaint = mutation({
  args: { complaintId: v.id("complaints") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (!profile || profile.role !== "admin") throw new Error("Unauthorized");

    const comments = await ctx.db
      .query("complaintComments")
      .withIndex("by_complaint", (q) => q.eq("complaintId", args.complaintId))
      .collect();
    for (const c of comments) await ctx.db.delete(c._id);

    const upvotes = await ctx.db
      .query("upvotes")
      .withIndex("by_complaint", (q) => q.eq("complaintId", args.complaintId))
      .collect();
    for (const u of upvotes) await ctx.db.delete(u._id);

    await ctx.db.delete(args.complaintId);
  },
});

export const getComplaintStats = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (!profile || profile.role !== "admin") throw new Error("Unauthorized");

    const allComplaints = await ctx.db.query("complaints").collect();
    const now = Date.now();

    const total = allComplaints.length;
    const pending = allComplaints.filter(c => c.status === "Pending").length;
    const inProgress = allComplaints.filter(c => c.status === "In Progress").length;
    const resolved = allComplaints.filter(c => c.status === "Resolved").length;
    const unseen = allComplaints.filter(c => !c.seenByAdmin).length;
    const overdue = allComplaints.filter(c =>
      c.dueDate && c.dueDate < now && c.status !== "Resolved"
    ).length;

    const byCategory: Record<string, number> = {};
    for (const c of allComplaints) {
      byCategory[c.category] = (byCategory[c.category] || 0) + 1;
    }

    const byDepartment: Record<string, number> = {};
    const resolvedByDepartment: Record<string, number> = {};
    const byLocation: Record<string, number> = {};
    for (const c of allComplaints) {
      if (c.department) {
        byDepartment[c.department] = (byDepartment[c.department] || 0) + 1;
        if (c.status === "Resolved") {
          resolvedByDepartment[c.department] = (resolvedByDepartment[c.department] || 0) + 1;
        }
      }
      if (c.location) {
        byLocation[c.location] = (byLocation[c.location] || 0) + 1;
      }
    }

    const byPriority: Record<string, number> = {};
    for (const c of allComplaints) {
      if (c.priority) {
        byPriority[c.priority] = (byPriority[c.priority] || 0) + 1;
      }
    }

    const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
    const dailyCounts: Record<string, number> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now - i * 24 * 60 * 60 * 1000);
      const key = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      dailyCounts[key] = 0;
    }
    for (const c of allComplaints) {
      if (c._creationTime >= sevenDaysAgo) {
        const d = new Date(c._creationTime);
        const key = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        if (key in dailyCounts) dailyCounts[key]++;
      }
    }

    const rated = allComplaints.filter(c => c.satisfactionRating !== undefined);
    const avgRating = rated.length > 0
      ? Math.round((rated.reduce((s, c) => s + (c.satisfactionRating ?? 0), 0) / rated.length) * 10) / 10
      : null;

    return {
      total, pending, inProgress, resolved, unseen, overdue,
      byCategory, byDepartment, byPriority,
      dailyTrend: Object.entries(dailyCounts).map(([date, count]) => ({ date, count })),
      avgRating,
      ratedCount: rated.length,
      byLocation,
      resolvedByDepartment,
    };
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    return await ctx.storage.generateUploadUrl();
  },
});

export const addComment = mutation({
  args: {
    complaintId: v.id("complaints"),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (!profile) throw new Error("Profile not found");

    const complaint = await ctx.db.get(args.complaintId);
    if (!complaint) throw new Error("Complaint not found");

    if (profile.role === "citizen" && complaint.userId !== userId) {
      throw new Error("Unauthorized");
    }

    await ctx.db.insert("complaintComments", {
      complaintId: args.complaintId,
      userId,
      authorName: profile.name,
      authorRole: profile.role,
      message: args.message.trim(),
    });

    // Notify the other party
    if (profile.role === "admin") {
      await ctx.db.insert("notifications", {
        userId: complaint.userId,
        type: "new_comment",
        title: "New official comment",
        message: `${profile.name} commented on "${complaint.title}"`,
        complaintId: args.complaintId,
        read: false,
      });
    } else {
      await ctx.scheduler.runAfter(0, internal.notificationsInternal.notifyAdminsNewComment, {
        complaintId: args.complaintId,
        complaintTitle: complaint.title,
        authorName: profile.name,
      });
    }
  },
});

export const getComments = query({
  args: { complaintId: v.id("complaints") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    return await ctx.db
      .query("complaintComments")
      .withIndex("by_complaint", (q) => q.eq("complaintId", args.complaintId))
      .order("asc")
      .collect();
  },
});

export const getComplaintTimeline = query({
  args: { complaintId: v.id("complaints") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    const complaint = await ctx.db.get(args.complaintId);
    if (!complaint) return [];

    // Citizens can only see their own complaint timeline.
    if (!profile || profile.role !== "admin") {
      if (complaint.userId !== userId) return [];
    }

    return await ctx.db
      .query("complaintTimeline")
      .withIndex("by_complaintId", (q) => q.eq("complaintId", args.complaintId))
      .order("asc")
      .take(50);
  },
});

export const deleteComment = mutation({
  args: { commentId: v.id("complaintComments") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const comment = await ctx.db.get(args.commentId);
    if (!comment) throw new Error("Comment not found");

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (comment.userId !== userId && profile?.role !== "admin") {
      throw new Error("Unauthorized");
    }

    await ctx.db.delete(args.commentId);
  },
});

export const submitSatisfactionRating = mutation({
  args: {
    complaintId: v.id("complaints"),
    rating: v.number(),
    feedback: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const complaint = await ctx.db.get(args.complaintId);
    if (!complaint) throw new Error("Complaint not found");
    if (complaint.userId !== userId) throw new Error("Unauthorized");
    if (complaint.status !== "Resolved") throw new Error("Can only rate resolved complaints");
    if (complaint.satisfactionRating !== undefined) throw new Error("Already rated");
    if (args.rating < 1 || args.rating > 5) throw new Error("Rating must be 1-5");

    await ctx.db.patch(args.complaintId, {
      satisfactionRating: args.rating,
      satisfactionFeedback: args.feedback?.trim(),
      ratedAt: Date.now(),
    });
  },
});
