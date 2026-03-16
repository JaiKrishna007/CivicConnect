import { internalAction, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: process.env.CONVEX_OPENAI_BASE_URL,
  apiKey: process.env.CONVEX_OPENAI_API_KEY,
});

const SLA_HOURS: Record<string, number> = {
  Critical: 24,
  High: 72,
  Medium: 168,
  Low: 336,
};

export const routeComplaint = internalAction({
  args: {
    complaintId: v.id("complaints"),
    title: v.string(),
    description: v.string(),
    category: v.string(),
    location: v.string(),
  },
  handler: async (ctx, args) => {
    const prompt = `You are a civic issue routing assistant for a government portal. Analyze the following civic complaint and return a JSON object with:
1. "department": The government department that should handle this (one of: "Roads & Infrastructure", "Sanitation & Waste", "Electrical & Lighting", "Water & Utilities", "Parks & Environment", "Public Safety", "General Administration")
2. "priority": Urgency level (one of: "Low", "Medium", "High", "Critical")
3. "summary": A concise 1-sentence summary of the issue for officials (max 100 chars)

Complaint details:
- Title: ${args.title}
- Category: ${args.category}
- Location: ${args.location}
- Description: ${args.description}

Respond ONLY with valid JSON, no markdown, no explanation.`;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4.1-nano",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 200,
      });

      const content = response.choices[0].message.content ?? "{}";
      const parsed = JSON.parse(content);

      const department = parsed.department ?? "General Administration";
      const priority = ["Low", "Medium", "High", "Critical"].includes(parsed.priority)
        ? parsed.priority
        : "Medium";
      const aiSummary = parsed.summary ?? args.title;

      await ctx.runMutation(internal.aiRouting.saveRouting, {
        complaintId: args.complaintId,
        department,
        priority,
        aiSummary,
      });
    } catch (e) {
      const fallbackMap: Record<string, string> = {
        Pothole: "Roads & Infrastructure",
        Garbage: "Sanitation & Waste",
        Streetlight: "Electrical & Lighting",
        "Water Leak": "Water & Utilities",
        Other: "General Administration",
      };
      await ctx.runMutation(internal.aiRouting.saveRouting, {
        complaintId: args.complaintId,
        department: fallbackMap[args.category] ?? "General Administration",
        priority: "Medium",
        aiSummary: args.title,
      });
    }
  },
});

export const saveRouting = internalMutation({
  args: {
    complaintId: v.id("complaints"),
    department: v.string(),
    priority: v.union(
      v.literal("Low"),
      v.literal("Medium"),
      v.literal("High"),
      v.literal("Critical")
    ),
    aiSummary: v.string(),
  },
  handler: async (ctx, args) => {
    const hours = SLA_HOURS[args.priority] ?? 168;
    const dueDate = Date.now() + hours * 60 * 60 * 1000;

    await ctx.db.patch(args.complaintId, {
      department: args.department,
      priority: args.priority,
      aiSummary: args.aiSummary,
      aiRoutingDone: true,
      dueDate,
      slaSoonNotified: false,
      slaOverdueNotified: false,
    });

    await ctx.db.insert("complaintTimeline", {
      complaintId: args.complaintId,
      eventType: "routing",
      actorRole: "system",
      actorName: "AI Routing",
      message: `Routed to ${args.department} with priority ${args.priority}. SLA due: ${new Date(dueDate).toLocaleString()}.`,
    });

    const now = Date.now();
    const delaySoonMs = Math.max(dueDate - now - 24 * 60 * 60 * 1000, 0);
    const delayOverdueMs = Math.max(dueDate - now, 0);

    // Best-effort scheduling. We still guard with `slaSoonNotified` / `slaOverdueNotified`
    // inside the handlers to prevent duplicates.
    await ctx.scheduler.runAfter(delaySoonMs, internal.sla.notifySlaSoon, {
      complaintId: args.complaintId,
    });
    await ctx.scheduler.runAfter(delayOverdueMs, internal.sla.notifySlaOverdue, {
      complaintId: args.complaintId,
    });
  },
});
