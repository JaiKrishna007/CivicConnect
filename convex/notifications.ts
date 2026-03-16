"use node";
import { internalAction } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { Resend } from "resend";

export const sendStatusUpdateEmail = internalAction({
  args: {
    complaintId: v.id("complaints"),
    newStatus: v.union(
      v.literal("Pending"),
      v.literal("In Progress"),
      v.literal("Resolved")
    ),
    adminNotes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    try {
      const data = await ctx.runQuery(internal.notificationsQuery.getComplaintEmailData, {
        complaintId: args.complaintId,
      });

      if (!data || !data.citizenEmail) return null;

      const resend = new Resend(process.env.CONVEX_RESEND_API_KEY);

      const statusEmoji: Record<string, string> = {
        "Pending": "⏳",
        "In Progress": "🔄",
        "Resolved": "✅",
      };

      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #2563eb, #1d4ed8); padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">🏛️ Civic Connect</h1>
            <p style="color: #bfdbfe; margin: 8px 0 0;">Your complaint status has been updated</p>
          </div>
          <div style="background: #f8fafc; padding: 24px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
            <h2 style="color: #1e293b; margin-top: 0;">${statusEmoji[args.newStatus]} Status Update</h2>
            <p style="color: #475569;">Your complaint <strong>"${data.title}"</strong> has been updated to:</p>
            <div style="background: white; border: 2px solid #2563eb; border-radius: 8px; padding: 16px; margin: 16px 0; text-align: center;">
              <span style="font-size: 20px; font-weight: bold; color: #2563eb;">${statusEmoji[args.newStatus]} ${args.newStatus}</span>
            </div>
            ${args.adminNotes ? `
            <div style="background: #eff6ff; border-left: 4px solid #2563eb; padding: 12px 16px; border-radius: 4px; margin: 16px 0;">
              <p style="margin: 0; color: #1e40af; font-weight: 600;">Official Notes:</p>
              <p style="margin: 8px 0 0; color: #1e293b;">${args.adminNotes}</p>
            </div>
            ` : ""}
            <p style="color: #64748b; font-size: 14px; margin-top: 24px;">
              Log in to Civic Connect to view full details and track your complaint.
            </p>
          </div>
        </div>
      `;

      await resend.emails.send({
        from: "Civic Connect <noreply@civicreport.app>",
        to: data.citizenEmail,
        subject: `${statusEmoji[args.newStatus]} Your complaint "${data.title}" is now ${args.newStatus}`,
        html,
      });
    } catch (e) {
      // Silently fail — email is best-effort
      console.log("Email notification failed:", e);
    }
    return null;
  },
});

