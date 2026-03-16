import { mutation } from "./_generated/server";
import { v } from "convex/values";
import { createAccount, retrieveAccount } from "@convex-dev/auth/server";

type DeptAdminSeed = {
  email: string;
  password: string;
  displayName: string;
};

// Dev-only: creates password accounts for testing government login flows.
const DEPT_ADMINS: DeptAdminSeed[] = [
  { email: "roads.admin@civicreport.local", password: "RoadsAdmin123!", displayName: "Roads & Infrastructure Admin" },
  { email: "sanitation.admin@civicreport.local", password: "SanitationAdmin123!", displayName: "Sanitation & Waste Admin" },
  { email: "electrical.admin@civicreport.local", password: "ElectricalAdmin123!", displayName: "Electrical & Lighting Admin" },
  { email: "water.admin@civicreport.local", password: "WaterAdmin123!", displayName: "Water & Utilities Admin" },
  { email: "parks.admin@civicreport.local", password: "ParksAdmin123!", displayName: "Parks & Environment Admin" },
  { email: "publicsafety.admin@civicreport.local", password: "PublicSafetyAdmin123!", displayName: "Public Safety Admin" },
  { email: "general.admin@civicreport.local", password: "GeneralAdmin123!", displayName: "General Administration Admin" },
];

export const seedDepartmentAdmins = mutation({
  args: {},
  returns: v.array(
    v.object({
      email: v.string(),
      displayName: v.string(),
    })
  ),
  handler: async (ctx) => {
    const seeded: Array<{ email: string; displayName: string }> = [];

    for (const admin of DEPT_ADMINS) {
      let user: { _id: any } | null = null;
      try {
        const created = await createAccount(ctx as any, {
          provider: "password",
          account: { id: admin.email, secret: admin.password },
          profile: { email: admin.email } as any,
          shouldLinkViaEmail: false,
          shouldLinkViaPhone: false,
        });
        user = created.user as any;
      } catch (e) {
        // If the account already exists, fetch it.
        const retrieved = await retrieveAccount(ctx as any, {
          provider: "password",
          account: { id: admin.email, secret: admin.password },
        });
        user = retrieved.user as any;
      }

      if (!user) continue;

      const existingProfile = await ctx.db
        .query("userProfiles")
        .withIndex("by_user", (q) => q.eq("userId", user._id))
        .unique();

      if (!existingProfile) {
        await ctx.db.insert("userProfiles", {
          userId: user._id,
          name: admin.displayName,
          role: "admin",
        });
      } else {
        await ctx.db.patch(existingProfile._id, {
          name: admin.displayName,
          role: "admin",
        });
      }

      seeded.push({ email: admin.email, displayName: admin.displayName });
    }

    return seeded;
  },
});

