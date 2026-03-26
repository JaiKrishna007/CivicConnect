"use client";
import { useAuthActions } from "@convex-dev/auth/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useMutation } from "convex/react";
import { api } from "../convex/_generated/api";

type SignInMode = "citizen" | "admin";

const DEPT_ADMIN_LOGINS: Array<{ email: string; password: string; displayName: string }> = [
  { email: "roads.admin@civicreport.local", password: "RoadsAdmin123!", displayName: "Roads & Infrastructure Admin" },
  { email: "sanitation.admin@civicreport.local", password: "SanitationAdmin123!", displayName: "Sanitation & Waste Admin" },
  { email: "electrical.admin@civicreport.local", password: "ElectricalAdmin123!", displayName: "Electrical & Lighting Admin" },
  { email: "water.admin@civicreport.local", password: "WaterAdmin123!", displayName: "Water & Utilities Admin" },
  { email: "parks.admin@civicreport.local", password: "ParksAdmin123!", displayName: "Parks & Environment Admin" },
  { email: "publicsafety.admin@civicreport.local", password: "PublicSafetyAdmin123!", displayName: "Public Safety Admin" },
  { email: "general.admin@civicreport.local", password: "GeneralAdmin123!", displayName: "General Administration Admin" },
];

export function SignInForm({ mode }: { mode: SignInMode }) {
  const { signIn } = useAuthActions();
  const [flow, setFlow] = useState<"signIn" | "signUp">("signIn");
  const [submitting, setSubmitting] = useState(false);
  const [seedReady, setSeedReady] = useState(mode !== "admin");

  const seedDepartmentAdmins = useMutation(api.devDepartmentAdmins.seedDepartmentAdmins);

  useEffect(() => {
    // Seed demo government accounts once per browser.
    if (mode !== "admin") return;
    const key = "civicreport:dept-admin-seeded";
    if (typeof window === "undefined") return;
    if (window.localStorage.getItem(key) === "1") {
      setSeedReady(true);
      return;
    }

    (async () => {
      try {
        await seedDepartmentAdmins({});
        window.localStorage.setItem(key, "1");
      } catch (e: any) {
        // Seeding should be best-effort; sign-in can still work if accounts already exist.
        toast.error(e?.message || "Failed to seed department admin accounts.");
      } finally {
        setSeedReady(true);
      }
    })();
  }, [mode, seedDepartmentAdmins]);

  useEffect(() => {
    if (mode !== "admin") setSeedReady(true);
  }, [mode]);

  return (
    <div className="w-full">
      <form
        className="flex flex-col gap-form-field"
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitting(true);
          const formData = new FormData(e.target as HTMLFormElement);
          formData.set("flow", mode === "admin" ? "signIn" : flow);
          void signIn("password", formData).catch((error) => {
            let toastTitle = "";
            if (error.message.includes("Invalid password")) {
              toastTitle = "Invalid password. Please try again.";
            } else {
              toastTitle =
                (mode === "admin" ? "signIn" : flow) === "signIn"
                  ? "Could not sign in, did you mean to sign up?"
                  : "Could not sign up, did you mean to sign in?";
            }
            toast.error(toastTitle);
            setSubmitting(false);
          });
        }}
      >
        <input
          className="auth-input-field"
          type="email"
          name="email"
          placeholder="Email"
          required
        />
        <input
          className="auth-input-field"
          type="password"
          name="password"
          placeholder="Password"
          required
        />
        <button
          className="auth-button"
          type="submit"
          disabled={submitting || (mode === "admin" && !seedReady)}
        >
          {mode === "admin" ? "Sign in" : flow === "signIn" ? "Sign in" : "Sign up"}
        </button>
        {mode !== "admin" && (
          <div className="text-center text-sm text-secondary">
            <span>
              {flow === "signIn"
                ? "Don't have an account? "
                : "Already have an account? "}
            </span>
            <button
              type="button"
              className="text-primary hover:text-primary-hover hover:underline font-medium cursor-pointer"
              onClick={() => setFlow(flow === "signIn" ? "signUp" : "signIn")}
            >
              {flow === "signIn" ? "Sign up instead" : "Sign in instead"}
            </button>
          </div>
        )}
      </form>
      {mode !== "admin" && (
        <>
          <div className="flex items-center justify-center my-4">
            <hr className="my-4 grow border-white/10" />
            <span className="mx-4 text-[10px] font-black uppercase tracking-widest text-secondary">OR CONTINUE WITH</span>
            <hr className="my-4 grow border-white/10" />
          </div>
          <button className="auth-button" onClick={() => void signIn("anonymous")}>
            Sign in anonymously
          </button>
        </>
      )}

      {mode === "admin" && (
        <div className="mt-6 glass-panel p-5 border border-primary/20 bg-primary/5">
          <p className="text-xs font-bold tracking-widest uppercase text-primary mb-4 flex items-center gap-2">
            <span>🏛️</span> Demo Admin Logins
          </p>
          <div className="space-y-3">
            {DEPT_ADMIN_LOGINS.map((d) => (
              <div key={d.email} className="glass-card border border-white/5 rounded-xl p-4 hover:border-primary/30 transition-colors">
                <p className="text-sm text-white font-bold mb-1">{d.displayName}</p>
                <div className="text-xs font-mono text-secondary space-y-1">
                  <p className="flex justify-between items-center"><span className="text-gray-500">Email:</span> <span className="text-primary">{d.email}</span></p>
                  <p className="flex justify-between items-center"><span className="text-gray-500">Pass:</span> <span className="text-gray-300">{d.password}</span></p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
