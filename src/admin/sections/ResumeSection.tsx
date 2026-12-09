import React, { useState } from "react";
import {
  Archive,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";
import { adminApi } from "../../services/cmsClient";
import type { ResumeVersion } from "../../types/cms";
import {
  AdminCard,
  ConfirmModal,
  FieldLabel,
  StatusBadge,
  ToggleSwitch,
  dangerBtnClass,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "../components/AdminPrimitives";

function formatBytes(bytes: number) {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ResumeSection({
  resumes,
  onSaved,
  onToast,
}: {
  resumes: ResumeVersion[];
  onSaved: () => Promise<void>;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [displayName, setDisplayName] = useState("Sourav_Dubey_Resume.pdf");
  const [versionLabel, setVersionLabel] = useState(`v${new Date().toISOString().slice(0, 10)}`);
  const [notes, setNotes] = useState("");
  const [activateNow, setActivateNow] = useState(true);
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [previewResume, setPreviewResume] = useState<ResumeVersion | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ResumeVersion | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const activeResume = resumes.find((r) => r.isActive) || null;

  const validateAndPickFile = (file: File | undefined) => {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      onToast("error", "Only PDF (.pdf) resume files are allowed.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      onToast("error", "Resume PDF must be 15 MB or smaller.");
      return;
    }
    setSelectedFile(file);
    if (!displayName) setDisplayName(file.name);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      onToast("error", "Please choose a PDF file to upload.");
      return;
    }
    setUploading(true);
    setProgress(0);
    try {
      const fd = new FormData();
      fd.append("file", selectedFile);
      fd.append("displayName", displayName.trim() || selectedFile.name);
      fd.append("versionLabel", versionLabel.trim() || "v1.0");
      fd.append("notes", notes.trim());
      fd.append("activateNow", String(activateNow));
      await adminApi.uploadResume(fd, setProgress);
      setSelectedFile(null);
      setNotes("");
      await onSaved();
      onToast(
        "success",
        activateNow
          ? "New resume uploaded and set as active public resume!"
          : "New resume version uploaded as draft."
      );
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Resume upload failed.");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleActivate = async (r: ResumeVersion) => {
    setBusyId(r.id);
    try {
      await adminApi.activateResume(r.id);
      await onSaved();
      onToast("success", `Activated ${r.displayName} (${r.versionLabel}) across Finder, Safari & Resume.`);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to activate resume.");
    } finally {
      setBusyId(null);
    }
  };

  const handleArchive = async (r: ResumeVersion) => {
    setBusyId(r.id);
    try {
      await adminApi.archiveResume(r.id);
      await onSaved();
      onToast("info", `Archived ${r.versionLabel}.`);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to archive resume.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await adminApi.deleteResume(deleteTarget.id);
      setDeleteTarget(null);
      await onSaved();
      onToast("success", "Resume version deleted.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to delete resume.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Active Resume Callout */}
      <AdminCard
        title="Active Public Resume"
        subtitle="Served dynamically at /api/public/resume/file and /files/resume.pdf across Finder, Safari, and Resume Window"
        actions={
          activeResume && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewResume(activeResume)}
                className={secondaryBtnClass}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Preview Active</span>
              </button>
              <a
                href={`/api/admin/resumes/${encodeURIComponent(activeResume.id)}/file?download=1`}
                className={primaryBtnClass}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </a>
            </div>
          )
        }
      >
        {activeResume ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-[12px] bg-rose-500/12 text-rose-500 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[14.5px] font-bold">{activeResume.displayName}</span>
                  <StatusBadge tone="success">
                    <CheckCircle2 className="w-3 h-3" /> Active ({activeResume.versionLabel})
                  </StatusBadge>
                </div>
                <div className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                  Original: {activeResume.originalFilename} · {formatBytes(activeResume.fileSize)} · Uploaded{" "}
                  {new Date(activeResume.createdAt).toLocaleDateString()}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-[13px] text-rose-500 font-medium">
            No active resume found. Upload or activate a PDF below.
          </p>
        )}
      </AdminCard>

      {/* Upload New Resume Version */}
      <form onSubmit={handleUpload}>
        <AdminCard title="Upload New Resume Version" subtitle="Validates genuine PDF signature server-side (max 15 MB)">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              validateAndPickFile(e.dataTransfer.files?.[0]);
            }}
            className={`rounded-[14px] border-2 border-dashed p-6 text-center transition-colors ${
              dragOver
                ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/10"
                : "border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03]"
            }`}
          >
            <Upload className="w-7 h-7 mx-auto text-[var(--accent-primary)] mb-2" />
            <div className="text-[13.5px] font-semibold">
              {selectedFile ? selectedFile.name : "Drag & drop your latest Resume PDF here"}
            </div>
            <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
              {selectedFile
                ? `${formatBytes(selectedFile.size)} · Ready to upload`
                : "Or select a PDF file from your computer"}
            </p>
            <label className={`${secondaryBtnClass} mt-3`}>
              <span>Choose PDF File</span>
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={(e) => validateAndPickFile(e.target.files?.[0])}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
            <FieldLabel label="Public Display Filename">
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Version Label">
              <input
                type="text"
                value={versionLabel}
                onChange={(e) => setVersionLabel(e.target.value)}
                placeholder="v2.0.0"
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Notes">
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Updated experience & projects"
                className={inputClass}
              />
            </FieldLabel>
          </div>

          <div className="mt-4">
            <ToggleSwitch
              checked={activateNow}
              onChange={setActivateNow}
              label="Set as Active Public Resume Immediately"
              description="Previous active version is preserved in Version History below"
            />
          </div>

          {uploading && (
            <div className="mt-4 space-y-1">
              <div className="flex justify-between text-[11.5px] font-medium">
                <span>Uploading & validating PDF...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-[var(--accent-primary)] transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          <div className="mt-5 flex justify-end">
            <button type="submit" disabled={!selectedFile || uploading} className={primaryBtnClass}>
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              <span>{uploading ? "Uploading..." : "Upload Resume"}</span>
            </button>
          </div>
        </AdminCard>
      </form>

      {/* Version History Table */}
      <AdminCard title="Resume Version History" subtitle="Preview, download, restore, archive, or safely remove old versions">
        <div className="divide-y divide-[var(--os-separator)] border border-[var(--os-separator)] rounded-[12px] overflow-hidden">
          {resumes.map((r) => (
            <div
              key={r.id}
              className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--surface-primary)]"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13.5px] font-semibold">{r.displayName}</span>
                  <StatusBadge tone={r.isActive ? "success" : r.state === "draft" ? "warning" : "neutral"}>
                    {r.isActive ? "Active" : r.state}
                  </StatusBadge>
                  <span className="text-[11.5px] font-mono text-[var(--text-secondary)]">{r.versionLabel}</span>
                </div>
                <div className="text-[11.5px] text-[var(--text-secondary)]">
                  {r.originalFilename} · {formatBytes(r.fileSize)} · {new Date(r.createdAt).toLocaleString()}
                  {r.notes ? ` · ${r.notes}` : ""}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button type="button" onClick={() => setPreviewResume(r)} className={secondaryBtnClass}>
                  Preview
                </button>
                <a
                  href={`/api/admin/resumes/${encodeURIComponent(r.id)}/file?download=1`}
                  className={secondaryBtnClass}
                >
                  <Download className="w-3.5 h-3.5" />
                </a>
                {!r.isActive && (
                  <>
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => handleActivate(r)}
                      className={primaryBtnClass}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Set Active</span>
                    </button>
                    {r.state !== "archived" && (
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => handleArchive(r)}
                        className={secondaryBtnClass}
                        title="Archive version"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => setDeleteTarget(r)}
                      className={dangerBtnClass}
                      title="Delete obsolete version"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </AdminCard>

      {/* Inline PDF Preview Modal */}
      {previewResume && (
        <div className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-4xl h-[85vh] rounded-[18px] border border-[var(--os-separator)] bg-[var(--surface-primary)] shadow-2xl flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--os-separator)] flex items-center justify-between">
              <div className="text-[14px] font-bold">
                {previewResume.displayName} ({previewResume.versionLabel})
              </div>
              <button type="button" onClick={() => setPreviewResume(null)} className={secondaryBtnClass}>
                Close
              </button>
            </div>
            <iframe
              src={`/api/admin/resumes/${encodeURIComponent(previewResume.id)}/file`}
              title={previewResume.displayName}
              className="flex-1 w-full border-0 bg-white"
            />
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Resume Version"
        description={`Permanently delete ${deleteTarget?.displayName} (${deleteTarget?.versionLabel})? This cannot be undone.`}
        confirmLabel="Delete Permanently"
        danger
        loading={Boolean(busyId)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
