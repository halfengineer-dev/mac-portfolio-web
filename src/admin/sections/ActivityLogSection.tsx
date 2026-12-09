import { useEffect, useState } from "react";
import { Download, History, Loader2, RotateCcw, Shield } from "lucide-react";
import { adminApi } from "../../services/cmsClient";
import type { AuditLogEntry, ContentVersion } from "../../types/cms";
import {
  AdminCard,
  ConfirmModal,
  StatusBadge,
  primaryBtnClass,
  secondaryBtnClass,
} from "../components/AdminPrimitives";

export default function ActivityLogSection({
  onRestored,
  onToast,
}: {
  onRestored: () => Promise<void>;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const [versions, setVersions] = useState<ContentVersion[]>([]);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [restoreTarget, setRestoreTarget] = useState<ContentVersion | null>(null);
  const [restoring, setRestoring] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [vRes, lRes] = await Promise.all([
        adminApi.fetchVersions(),
        adminApi.fetchAuditLogs(80),
      ]);
      setVersions(vRes.versions);
      setLogs(lRes.logs);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to load history.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRestore = async () => {
    if (!restoreTarget) return;
    setRestoring(true);
    try {
      await adminApi.restoreVersion(restoreTarget.id);
      setRestoreTarget(null);
      await onRestored();
      await load();
      onToast("success", `Restored version: ${restoreTarget.summary}. Review and Publish when ready.`);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Restore failed.");
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminCard
        title="Portfolio Backup & Export"
        subtitle="Download a complete structured JSON export of draft and published CMS content"
        actions={
          <a href="/api/admin/backup/export" className={primaryBtnClass}>
            <Download className="w-3.5 h-3.5" />
            <span>Export Full Backup JSON</span>
          </a>
        }
      >
        <p className="text-[12.5px] text-[var(--text-secondary)]">
          Backups include your Personal Profile, About Me blocks, Experience, Education, Skills, Projects, Finder Documents, Wallpapers, Dock Configuration, Music Metadata, Safari Links, Social Profiles, Desktop Config, SEO, and Appearance defaults.
        </p>
      </AdminCard>

      <AdminCard
        title="Content Version History & Rollback"
        subtitle="Restore previous versions of Profile, About Me, Projects, Finder files, Resumes, Settings, or Global Snapshots"
      >
        {loading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-[13px] opacity-65">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading version history...
          </div>
        ) : (
          <div className="divide-y divide-[var(--os-separator)] border border-[var(--os-separator)] rounded-[12px] overflow-hidden max-h-[340px] overflow-y-auto os-scroll">
            {versions.map((v) => (
              <div key={v.id} className="p-3 flex flex-wrap items-center justify-between gap-3 text-[12.5px]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <History className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                    <span className="font-semibold">{v.summary}</span>
                    <StatusBadge tone="info">{v.entity_type}</StatusBadge>
                    <StatusBadge>{v.operation}</StatusBadge>
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    By {v.admin_username || "admin"} · {new Date(v.created_at).toLocaleString()}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRestoreTarget(v)}
                  className={secondaryBtnClass}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </AdminCard>

      <AdminCard title="Security & Mutation Audit Log" subtitle="Immutable trail of authentication, uploads, edits, restores, and publications">
        <div className="divide-y divide-[var(--os-separator)] border border-[var(--os-separator)] rounded-[12px] overflow-hidden max-h-[360px] overflow-y-auto os-scroll">
          {logs.map((log) => (
            <div key={log.id} className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <div className="flex items-center gap-2 min-w-0">
                <Shield className="w-3.5 h-3.5 text-[var(--text-tertiary)] shrink-0" />
                <span className="font-mono font-semibold">{log.action}</span>
                <span className="text-[var(--text-secondary)] truncate">
                  {log.resource_type}
                  {log.resource_id ? ` (${log.resource_id})` : ""}
                </span>
              </div>
              <div className="text-[11px] text-[var(--text-tertiary)]">
                {log.admin_username || "system"} · {log.ip_address} · {new Date(log.created_at).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      </AdminCard>

      <ConfirmModal
        open={Boolean(restoreTarget)}
        title="Restore Previous Version"
        description={`Restore "${restoreTarget?.summary}" into your draft workspace?`}
        confirmLabel="Restore Version"
        loading={restoring}
        onCancel={() => setRestoreTarget(null)}
        onConfirm={handleRestore}
      />
    </div>
  );
}
