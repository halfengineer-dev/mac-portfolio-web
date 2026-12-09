import React, { useState } from "react";
import { ArrowLeft, KeyRound, Loader2, Lock, ShieldCheck, UserPlus } from "lucide-react";
import { loginAdminAccount, setupAdminAccount } from "../../services/cmsClient";
import type { AdminUser } from "../../types/cms";
import { FieldLabel, inputClass, primaryBtnClass } from "./AdminPrimitives";

export default function AdminLogin({
  initialized,
  onAuthenticated,
}: {
  initialized: boolean;
  onAuthenticated: (user: AdminUser) => void;
}) {
  const [identifier, setIdentifier] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [username, setUsername] = useState("sourav");
  const [displayName, setDisplayName] = useState("Sourav Dubey");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!initialized) {
      if (password.length < 8) {
        setError("Password must be at least 8 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      setSubmitting(true);
      try {
        const res = await setupAdminAccount({ email, username, phone: phone.trim() || undefined, displayName, password });
        onAuthenticated(res.user);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to create admin account.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginAdminAccount({ identifier, password });
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="h-dvh w-full flex items-start sm:items-center justify-center p-4 py-8 relative overflow-y-auto os-scroll"
      style={{
        backgroundImage:
          "linear-gradient(160deg, rgba(10,16,32,0.58) 0%, rgba(16,24,48,0.72) 100%), url('/images/Golden%20Coastal%20Sunset%20Bridge.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="w-full max-w-md rounded-[24px] tahoe-glass-elevated p-7 space-y-6 text-[var(--text-primary)]">
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-14 h-14 rounded-[18px] bg-gradient-to-br from-[#007aff] via-[#5856d6] to-[#af52de] text-white flex items-center justify-center shadow-lg">
            {initialized ? <Lock className="w-6 h-6" /> : <UserPlus className="w-6 h-6" />}
          </div>
          <h1 className="text-[20px] font-bold tracking-tight">
            {initialized ? "Portfolio Admin Console" : "Initialize Admin Account"}
          </h1>
          <p className="text-[12.5px] text-[var(--text-secondary)] max-w-xs">
            {initialized
              ? "Sign in with your administrator credentials to manage your macOS portfolio."
              : "Create the owner administrator account for your PostgreSQL portfolio CMS."}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-[12px] bg-rose-500/14 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-[12.5px] font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {initialized ? (
            <>
              <FieldLabel label="Phone Number, Email, or Username" required>
                <input
                  type="text"
                  required
                  autoFocus
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Phone number, email, or username"
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Password" required>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className={inputClass}
                />
              </FieldLabel>
            </>
          ) : (
            <>
              <FieldLabel label="Display Name" required>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className={inputClass}
                />
              </FieldLabel>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldLabel label="Username" required>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className={inputClass}
                  />
                </FieldLabel>
                <FieldLabel label="Email" required>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className={inputClass}
                  />
                </FieldLabel>
              </div>
              <FieldLabel label="Phone Number (Optional)">
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +919876543210"
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Password (min 8 chars)" required>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Confirm Password" required>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className={inputClass}
                />
              </FieldLabel>
            </>
          )}

          <button type="submit" disabled={submitting} className={`${primaryBtnClass} w-full py-2.5 mt-1`}>
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <KeyRound className="w-4 h-4" />
            )}
            <span>{initialized ? "Sign In to Admin" : "Create Owner Account"}</span>
          </button>
        </form>

        <div className="pt-2 border-t border-[var(--os-separator)] flex items-center justify-between text-[11.5px] text-[var(--text-secondary)]">
          <a href="/" className="inline-flex items-center gap-1 hover:text-[var(--accent-primary)]">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Portfolio</span>
          </a>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Server-side Protected</span>
          </span>
        </div>
      </div>
    </div>
  );
}
