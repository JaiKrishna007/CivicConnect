import { action, internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";
import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: process.env.CONVEX_OPENAI_BASE_URL,
  apiKey: process.env.CONVEX_OPENAI_API_KEY,
});

export const getChatHistory = query({
  args: { sessionId: v.string() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    return await ctx.db
      .query("chatMessages")
      .withIndex("by_user_and_session", (q) =>
        q.eq("userId", userId).eq("sessionId", args.sessionId)
      )
      .order("asc")
      .take(30);
  },
});

export const sendChatMessage = action({
  args: {
    message: v.string(),
    sessionId: v.string(),
  },
  handler: async (ctx, args): Promise<string> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    await ctx.runMutation(internal.chatbot.saveMessage, {
      userId,
      role: "user",
      content: args.message,
      sessionId: args.sessionId,
    });

    const role: string = await ctx.runQuery(internal.chatbot.getUserRole, { userId });

    let complaintsContext = "";
    let systemPrompt = "";

    if (role === "admin") {
      const adminData = await ctx.runQuery(internal.chatbot.getAdminContextForChat);
      complaintsContext =
        `\n--- LIVE SYSTEM STATUS ---\n` +
        `- Total Pending Tickets: ${adminData.pendingCount}\n` +
        `- Total Overdue Escalations: ${adminData.overdueCount}\n` +
        `- Top Urgent/Critical Active Tickets:\n` +
        (adminData.urgent.length > 0
          ? adminData.urgent
              .map(
                (c: any) =>
                  `  * [ID: #${c.id.slice(-6).toUpperCase()}] "${c.title}" | Dept: ${c.department || "Unassigned"} | Priority: ${c.priority} | Status: ${c.status}`
              )
              .join("\n")
          : "  * No urgent active tickets right now.\n");

      systemPrompt =
        `You are the Internal Dispatch Assistant for Civic Connect. You help municipal staff and admins manage the city's issue queue.\n\n` +
        `You can:\n- Summarize the current queue health\n- Flag urgent issues that need immediate dispatch\n- Advise on operating procedures\n\n` +
        complaintsContext +
        `\n\nKeep responses strictly professional, deeply analytical, and highly structured. If asked about current issues, refer strictly to the IDs and data passed in the live system status above.`;
    } else {
      type ComplaintSummary = { title: string; category: string; status: string; _creationTime: number };
      const userComplaints: ComplaintSummary[] = await ctx.runQuery(
        internal.chatbot.getUserComplaintsForChat,
        { userId }
      );

      complaintsContext =
        userComplaints.length > 0
          ? "\nUser's complaints:\n" +
            userComplaints
              .map(
                (c) =>
                  `- "${c.title}" (${c.category}, ${c.status}, submitted ${new Date(c._creationTime).toLocaleDateString()})`
              )
              .join("\n")
          : "\nUser has no complaints submitted yet.";

      systemPrompt =
        `You are a helpful civic assistant for Civic Connect, a platform where citizens report local issues to the government.\n\n` +
        `You help citizens:\n- Check the status of their complaints\n- Understand how to report issues\n` +
        `- Learn about the complaint process\n- Get guidance on what information to include in reports\n\n` +
        complaintsContext +
        `\n\nKeep responses concise, friendly, and helpful. If asked about a specific complaint status, refer to the user's complaints listed above.\n` +
        `Categories available: Pothole, Garbage, Streetlight, Water Leak, Other.\n` +
        `Statuses: Pending (just submitted), In Progress (being worked on), Resolved (fixed).`;
    }

    type HistoryItem = { role: string; content: string };
    const history: HistoryItem[] = await ctx.runQuery(internal.chatbot.getHistoryForContext, {
      userId,
      sessionId: args.sessionId,
    });

    type ChatMessage = { role: "system" | "user" | "assistant"; content: string };
    const messages: ChatMessage[] = [
      { role: "system", content: systemPrompt },
      ...history.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
      { role: "user", content: args.message },
    ];

    const response = await openai.chat.completions.create({
      model: "gpt-4.1-nano",
      messages,
      max_tokens: 400,
    });

    const reply: string =
      response.choices[0].message.content ??
      "I'm sorry, I couldn't process that. Please try again.";

    await ctx.runMutation(internal.chatbot.saveMessage, {
      userId,
      role: "assistant",
      content: reply,
      sessionId: args.sessionId,
    });

    return reply;
  },
});

export const saveMessage = internalMutation({
  args: {
    userId: v.id("users"),
    role: v.union(v.literal("user"), v.literal("assistant")),
    content: v.string(),
    sessionId: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("chatMessages", {
      userId: args.userId,
      role: args.role,
      content: args.content,
      sessionId: args.sessionId,
    });
  },
});

export const getHistoryForContext = internalQuery({
  args: { userId: v.id("users"), sessionId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("chatMessages")
      .withIndex("by_user_and_session", (q) =>
        q.eq("userId", args.userId).eq("sessionId", args.sessionId)
      )
      .order("asc")
      .take(10);
  },
});

export const getUserComplaintsForChat = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("complaints")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(10);
  },
});

export const clearChatHistory = mutation({
  args: { sessionId: v.string() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const messages = await ctx.db
      .query("chatMessages")
      .withIndex("by_user_and_session", (q) =>
        q.eq("userId", userId).eq("sessionId", args.sessionId)
      )
      .collect();
    for (const m of messages) await ctx.db.delete(m._id);
  },
});

export const getUserRole = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();
    return profile?.role ?? "citizen";
  },
});

export const getAdminContextForChat = internalQuery({
  args: {},
  handler: async (ctx) => {
    const allComplaints = await ctx.db.query("complaints").collect();
    const active = allComplaints.filter((c) => c.status !== "Resolved");
    
    // Prioritize critical/high first, then most recent
    const urgent = active
      .filter((c) => c.priority === "Critical" || c.priority === "High")
      .sort((a, b) => b._creationTime - a._creationTime)
      .slice(0, 10);

    const pendingCount = active.filter((c) => c.status === "Pending").length;
    
    const now = Date.now();
    const overdueCount = active.filter((c) => c.dueDate && c.dueDate < now).length;

    return {
      urgent: urgent.map((c) => ({
        id: c._id,
        title: c.title,
        priority: c.priority,
        status: c.status,
        department: c.department,
      })),
      pendingCount,
      overdueCount,
    };
  },
});
