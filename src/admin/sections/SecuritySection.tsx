import React, { useEffect, useState } from "react";
import { KeyRound, Loader2, LogOut, ShieldCheck } from "lucide-react";
import {
  changePassword,
  fetchAdminSessions,
  revokeOtherAdminSessions,
} from "../../services/cmsClient";
import type { AdminUser } from "../../types/cms";
import {
  AdminCard,
  FieldLabel,
  StatusBadge,
  dangerBtnClass,
  inputClass,
  primaryBtnClass,
} from "../components/AdminPrimitives";

export default function SecuritySection({
  user,
  onToast,
}: {
  user: AdminUser;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [sessions, setSessions] = useState<
    Array<{ id: string; ip_address: string; user_agent: string; expires_at: string; created_at: string }>
  >([]);
  const [currentSessionId, setCurrentSessionId] = useState("");

  const loadSessions = async () => {
    try {
      const res = await fetchAdminSessions();
      setSessions(res.sessions);
      setCurrentSessionId(res.currentSessionId);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      onToast("error", "New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      onToast("error", "New passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      await loadSessions();
      onToast("success", "Admin password updated and other sessions revoked.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to update password.");
    } finally {
      setSaving(false);
    }
  };

  const handleRevokeOthers = async () => {
    setSaving(true);
    try {
      await revokeOtherAdminSessions();
      await loadSessions();
      onToast("success", "All other active admin sessions have been signed out.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to revoke sessions.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminCard title="Administrator Account" subtitle="Authenticated via HttpOnly session cookie + CSRF protection + scrypt hashing">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">Display Name</div>
            <div className="font-semibold mt-0.5">{user.displayName}</div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">Username</div>
            <div className="font-mono font-semibold mt-0.5">{user.username}</div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">Email</div>
            <div className="font-semibold mt-0.5">{user.email}</div>
          </div>
        </div>
      </AdminCard>

      <form onSubmit={handlePasswordChange}>
        <AdminCard title="Change Admin Password" subtitle="Revokes all other active sessions automatically">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FieldLabel label="Current Password" required>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="New Password (min 8 chars)" required>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Confirm New Password" required>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputClass}
              />
            </FieldLabel>
          </div>
          <div className="mt-4 flex justify-end">
            <button type="submit" disabled={saving} className={primaryBtnClass}>
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
              <span>Update Password</span>
            </button>
          </div>
        </AdminCard>
      </form>

      <AdminCard
        title="Active Admin Sessions"
        subtitle="Manage signed-in browsers and devices"
        actions={
          <button type="button" onClick={handleRevokeOthers} disabled={saving} className={dangerBtnClass}>
            <LogOut className="w-3.5 h-3.5" />
            <span>Revoke Other Sessions</span>
          </button>
        }
      >
        <div className="divide-y divide-[var(--os-separator)] border border-[var(--os-separator)] rounded-[12px] overflow-hidden">
          {sessions.map((s) => (
            <div key={s.id} className="p-3.5 flex items-center justify-between gap-3 text-[12.5px]">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span className="font-semibold">{s.ip_address || "Local"}</span>
                  {s.id === currentSessionId && <StatusBadge tone="success">Current Session</StatusBadge>}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                  {s.user_agent} · Created {new Date(s.created_at).toLocaleString()}
                </div>
              </div>
              <div className="text-[11px] text-[var(--text-tertiary)] shrink-0">
                Expires {new Date(Number(s.expires_at)).toLocaleDateString()}
              </div>
            </div>
          ))}
        </div>
      </AdminCard>
    </div>
  );
}
