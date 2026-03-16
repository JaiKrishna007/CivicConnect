import { action, internalQuery } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import OpenAI from "openai";
import { getAuthUserId } from "@convex-dev/auth/server";

const openai = new OpenAI({
  baseURL: process.env.CONVEX_OPENAI_BASE_URL,
  apiKey: process.env.CONVEX_OPENAI_API_KEY,
});

type SimilarComplaint = { id: string; title: string; location: string; similarity: string };

export const findSimilarComplaints = action({
  args: {
    title: v.string(),
    description: v.string(),
    category: v.string(),
    location: v.string(),
  },
  handler: async (ctx, args): Promise<SimilarComplaint[]> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const candidates = await ctx.runQuery(internal.duplicateDetection.getCandidates, {
      category: args.category,
    });

    if (candidates.length === 0) return [];

    const candidateList = candidates
      .slice(0, 15)
      .map((c: { _id: string; title: string; location: string; description: string }, i: number) =>
        `${i + 1}. ID:${c._id} | Title: "${c.title}" | Location: "${c.location}" | Desc: "${c.description.slice(0, 100)}"`
      )
      .join("\n");

    const prompt =
      `You are a duplicate complaint detector for a civic issue portal.\n\n` +
      `New complaint:\n- Title: "${args.title}"\n- Category: ${args.category}\n` +
      `- Location: "${args.location}"\n- Description: "${args.description.slice(0, 200)}"\n\n` +
      `Existing open complaints in same category:\n${candidateList}\n\n` +
      `Return a JSON array of objects for complaints that are likely duplicates or very similar. ` +
      `Each object: { "id": "...", "similarity": "brief reason why similar" }. ` +
      `Return empty array [] if no strong matches. Respond ONLY with valid JSON.`;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4.1-nano",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 300,
      });

      const content = response.choices[0].message.content ?? "[]";
      const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      const matches = JSON.parse(cleaned);

      if (!Array.isArray(matches)) return [];

      return matches
        .filter((m: { id?: string; similarity?: string }) => m.id && m.similarity)
        .map((m: { id: string; similarity: string }) => {
          const candidate = candidates.find(
            (c: { _id: string }) => c._id === m.id
          ) as { _id: string; title: string; location: string } | undefined;
          return candidate
            ? { id: m.id, title: candidate.title, location: candidate.location, similarity: m.similarity }
            : null;
        })
        .filter((x: SimilarComplaint | null): x is SimilarComplaint => x !== null);
    } catch {
      return [];
    }
  },
});

export const getCandidates = internalQuery({
  args: { category: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("complaints")
      .withIndex("by_category", (q) => q.eq("category", args.category as any))
      .filter((q) => q.neq(q.field("status"), "Resolved"))
      .order("desc")
      .take(20);
  },
});
