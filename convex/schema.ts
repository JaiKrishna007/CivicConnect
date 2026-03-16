import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  complaints: defineTable({
    userId: v.id("users"),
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
    status: v.union(
      v.literal("Pending"),
      v.literal("In Progress"),
      v.literal("Resolved")
    ),
    adminNotes: v.optional(v.string()),
    department: v.optional(v.string()),
    priority: v.optional(v.union(
      v.literal("Low"),
      v.literal("Medium"),
      v.literal("High"),
      v.literal("Critical")
    )),
    aiSummary: v.optional(v.string()),
    aiRoutingDone: v.optional(v.boolean()),
    seenByAdmin: v.optional(v.boolean()),
    seenAt: v.optional(v.number()),
    seenByAdminName: v.optional(v.string()),
    // SLA
    dueDate: v.optional(v.number()),
    slaSoonNotified: v.optional(v.boolean()),
    slaOverdueNotified: v.optional(v.boolean()),
    // Satisfaction
    satisfactionRating: v.optional(v.number()),
    satisfactionFeedback: v.optional(v.string()),
    ratedAt: v.optional(v.number()),
    // Feature 3: Multi-Admin Assignment
    assignedTo: v.optional(v.id("users")),
    assignedToName: v.optional(v.string()),
    assignedAt: v.optional(v.number()),
    // Feature 5: Upvoting
    upvoteCount: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"])
    .index("by_category", ["category"])
    .index("by_department", ["department"])
    .index("by_assigned", ["assignedTo"]),

  complaintTimeline: defineTable({
    complaintId: v.id("complaints"),
    eventType: v.union(
      v.literal("created"),
      v.literal("routing"),
      v.literal("seen"),
      v.literal("assigned"),
      v.literal("unassigned"),
      v.literal("status_updated"),
    ),
    actorRole: v.union(
      v.literal("citizen"),
      v.literal("admin"),
      v.literal("system"),
    ),
    actorName: v.optional(v.string()),
    message: v.string(),
    // For status change events (optional for other event types)
    fromStatus: v.optional(v.string()),
    toStatus: v.optional(v.string()),
  }).index("by_complaintId", ["complaintId"]),

  complaintComments: defineTable({
    complaintId: v.id("complaints"),
    userId: v.id("users"),
    authorName: v.string(),
    authorRole: v.union(v.literal("citizen"), v.literal("admin")),
    message: v.string(),
  }).index("by_complaint", ["complaintId"]),

  userProfiles: defineTable({
    userId: v.id("users"),
    role: v.union(v.literal("citizen"), v.literal("admin")),
    name: v.string(),
    emailNotifications: v.optional(v.boolean()),
  }).index("by_user", ["userId"]),

  // In-app notifications
  notifications: defineTable({
    userId: v.id("users"),
    type: v.union(
      v.literal("status_update"),
      v.literal("new_complaint"),
      v.literal("new_comment"),
      v.literal("overdue"),
      v.literal("assigned")
    ),
    title: v.string(),
    message: v.string(),
    complaintId: v.optional(v.id("complaints")),
    read: v.boolean(),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_read", ["userId", "read"]),

  // Feature 5: Upvotes
  upvotes: defineTable({
    complaintId: v.id("complaints"),
    userId: v.id("users"),
  })
    .index("by_complaint", ["complaintId"])
    .index("by_user_and_complaint", ["userId", "complaintId"]),

  // Feature 4: Chatbot messages
  chatMessages: defineTable({
    userId: v.id("users"),
    role: v.union(v.literal("user"), v.literal("assistant")),
    content: v.string(),
    sessionId: v.string(),
  })
    .index("by_user_and_session", ["userId", "sessionId"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
