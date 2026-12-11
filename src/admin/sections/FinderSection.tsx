import React, { useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Bold,
  Code,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode,
  FileText,
  Folder,
  FolderPlus,
  Heading2,
  Image as ImageIcon,
  Italic,
  KeyRound,
  Link2,
  List,
  Loader2,
  Lock,
  Plus,
  Rocket,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { adminApi } from "../../services/cmsClient";
import type { FinderDocument, FinderFolder, LockedFolderConfig } from "../../types/cms";
import { SafeMarkdownView } from "../../utils/safeMarkdown";
import MediaPickerModal from "../components/MediaPickerModal";
import {
  AdminCard,
  ConfirmModal,
  FieldLabel,
  StatusBadge,
  ToggleSwitch,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "../components/AdminPrimitives";

function formatFileBytes(bytes?: number) {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function FinderSection({
  folders,
  documents,
  lockedFolder,
  onSaved,
  onToast,
}: {
  folders: FinderFolder[];
  documents: FinderDocument[];
  lockedFolder?: LockedFolderConfig;
  onSaved: () => Promise<void>;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const lockedFolderObj = useMemo(
    () => folders.find((f) => f.isLocked || f.locationType === "locked") || null,
    [folders]
  );

  const [selectedFolderId, setSelectedFolderId] = useState<string>(folders[0]?.id || "");
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderParentId, setNewFolderParentId] = useState<string>("");

  const [docForm, setDocForm] = useState<{
    id?: string;
    folderId: string;
    name: string;
    fileType: FinderDocument["fileType"];
    subtitle: string;
    draftContent: string;
    urlHref: string;
    imageUrl: string;
    previewUrl?: string;
    hasStoredFile?: boolean;
    visible: boolean;
    status: FinderDocument["status"];
  } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [publishUploadsNow, setPublishUploadsNow] = useState(true);
  const [dragOverUpload, setDragOverUpload] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<FinderDocument | null>(null);

  const [lockSettingsOpen, setLockSettingsOpen] = useState(false);
  const [lockEnabled, setLockEnabled] = useState<boolean>(lockedFolder?.enabled !== false);
  const [lockHint, setLockHint] = useState<string>(lockedFolder?.hint || "");
  const [newLockPassword, setNewLockPassword] = useState("");
  const [showLockPassword, setShowLockPassword] = useState(false);
  const [savingLockSettings, setSavingLockSettings] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const selectedFolder = useMemo(
    () => folders.find((f) => f.id === selectedFolderId) || null,
    [folders, selectedFolderId]
  );
  const isSelectedFolderLocked = Boolean(
    selectedFolder?.isLocked || selectedFolder?.locationType === "locked"
  );

  const folderDocs = useMemo(
    () =>
      documents
        .filter((d) => d.folderId === selectedFolderId)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [documents, selectedFolderId]
  );

  const openDocForEdit = (doc: FinderDocument) => {
    setSelectedDocId(doc.id);
    setDocForm({
      id: doc.id,
      folderId: doc.folderId,
      name: doc.name,
      fileType: doc.fileType,
      subtitle: doc.subtitle || "",
      draftContent: doc.draftContent ?? doc.content ?? "",
      urlHref: doc.urlHref || "",
      imageUrl: doc.imageUrl || "",
      previewUrl: doc.previewUrl,
      hasStoredFile: doc.hasStoredFile,
      visible: doc.visible,
      status: doc.status,
    });
    setDirty(false);
  };

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const targetFolderId = selectedFolderId || lockedFolderObj?.id || folders[0]?.id;
    if (!targetFolderId) {
      onToast("error", "Select a Finder folder first.");
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    let uploadedCount = 0;
    let lastUploaded: FinderDocument | null = null;
    const filesArr = Array.from(fileList);

    try {
      for (let i = 0; i < filesArr.length; i += 1) {
        const file = filesArr[i];
        const fd = new FormData();
        fd.append("file", file);
        fd.append("folderId", targetFolderId);
        fd.append("name", file.name);
        fd.append("visible", "true");
        fd.append("publishNow", publishUploadsNow ? "true" : "false");

        const res = await adminApi.uploadFinderDocument(fd, (pct) => {
          const overall = Math.round(((i + pct / 100) / filesArr.length) * 100);
          setUploadProgress(overall);
        });
        uploadedCount += 1;
        if (res?.document) {
          lastUploaded = res.document;
        }
      }
      await onSaved();
      if (lastUploaded) {
        setSelectedDocId(lastUploaded.id);
      }
      onToast(
        "success",
        `Uploaded ${uploadedCount} file${uploadedCount > 1 ? "s" : ""} to ${selectedFolder?.name || "Finder"}${
          publishUploadsNow ? " (live)" : " (draft)"
        }.`
      );
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "File upload failed.");
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (uploadInputRef.current) uploadInputRef.current.value = "";
    }
  };

  const handleSaveLockSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLockSettings(true);
    try {
      await adminApi.updateLockedFolderSettings({
        enabled: lockEnabled,
        hint: lockHint,
        ...(newLockPassword.trim() ? { newPassword: newLockPassword } : {}),
      });
      setNewLockPassword("");
      await onSaved();
      onToast("success", "Locked Folder security settings updated.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to update Locked Folder settings.");
    } finally {
      setSavingLockSettings(false);
    }
  };

  const startNewDoc = (fileType: "txt" | "md" | "json") => {
    const ext = fileType;
    setSelectedDocId(null);
    setDocForm({
      folderId: selectedFolderId || folders[0]?.id || "",
      name: `untitled.${ext}`,
      fileType,
      subtitle: "",
      draftContent: fileType === "md" ? "# New Document\n\nStart writing Markdown..." : "",
      urlHref: "",
      imageUrl: "",
      visible: true,
      status: "draft",
    });
    setDirty(true);
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    setSaving(true);
    try {
      await adminApi.createFinderFolder({
        name: newFolderName.trim(),
        parentId: newFolderParentId || null,
      });
      setNewFolderName("");
      setNewFolderOpen(false);
      await onSaved();
      onToast("success", "Finder folder created.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to create folder.");
    } finally {
      setSaving(false);
    }
  };

  const saveDocument = async (publishNow: boolean) => {
    if (!docForm) return;
    setSaving(true);
    try {
      const res = (await adminApi.saveFinderDocument({
        ...docForm,
        publishNow,
      })) as { document: FinderDocument };
      setDirty(false);
      await onSaved();
      if (res?.document?.id) {
        setSelectedDocId(res.document.id);
        setDocForm((prev) => (prev ? { ...prev, id: res.document.id, status: publishNow ? "published" : "draft" } : null));
      }
      onToast(
        "success",
        publishNow
          ? `"${docForm.name}" published! Public Finder now shows the latest content.`
          : `Saved draft for "${docForm.name}".`
      );
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to save document.");
    } finally {
      setSaving(false);
    }
  };

  const duplicateDoc = async (doc: FinderDocument) => {
    setSaving(true);
    try {
      await adminApi.duplicateFinderDocument(doc.id);
      await onSaved();
      onToast("success", `Duplicated "${doc.name}".`);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Duplicate failed.");
    } finally {
      setSaving(false);
    }
  };

  const moveDocOrder = async (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= folderDocs.length) return;
    const ids = folderDocs.map((d) => d.id);
    const [m] = ids.splice(idx, 1);
    ids.splice(nextIdx, 0, m);
    await adminApi.reorderFinderDocuments(ids);
    await onSaved();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminApi.deleteFinderDocument(deleteTarget.id);
      if (selectedDocId === deleteTarget.id) {
        setSelectedDocId(null);
        setDocForm(null);
      }
      setDeleteTarget(null);
      await onSaved();
      onToast("success", `Deleted "${deleteTarget.name}".`);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setSaving(false);
    }
  };

  const insertFormatting = (before: string, after = "") => {
    const el = textareaRef.current;
    if (!el || !docForm) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const text = docForm.draftContent;
    const selected = text.slice(start, end) || "text";
    const next = text.slice(0, start) + before + selected + after + text.slice(end);
    setDocForm({ ...docForm, draftContent: next });
    setDirty(true);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  const wordCount = docForm?.draftContent.trim()
    ? docForm.draftContent.trim().split(/\s+/).length
    : 0;
  const charCount = docForm?.draftContent.length || 0;

  return (
    <div className="space-y-6">
      <input
        ref={uploadInputRef}
        type="file"
        multiple
        accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.avif,.svg,.mp4,.mov,.webm,.mp3,.m4a,.wav,.ogg,.aac,.flac,.txt,.md,.json"
        className="hidden"
        onChange={(e) => handleUploadFiles(e.target.files)}
      />

      <AdminCard
        title="Finder & Locked Folder Manager"
        subtitle="Manage folders, Locked Folder protected files, PDFs, images, videos, audio, and TXT/Markdown/JSON documents"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {lockedFolderObj && (
              <button
                type="button"
                onClick={() => {
                  setSelectedFolderId(lockedFolderObj.id);
                  setLockSettingsOpen((v) =>
                    selectedFolderId === lockedFolderObj.id ? !v : true
                  );
                }}
                className={
                  isSelectedFolderLocked
                    ? "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-[12px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 cursor-pointer"
                    : secondaryBtnClass
                }
              >
                <Lock className="w-3.5 h-3.5 text-amber-500" />
                <span>Locked Folder</span>
              </button>
            )}
            <button
              type="button"
              disabled={uploading}
              onClick={() => uploadInputRef.current?.click()}
              className={primaryBtnClass}
            >
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              <span>{uploading ? `Uploading ${uploadProgress}%` : "Upload PDF / Image / Doc"}</span>
            </button>
            <button
              type="button"
              onClick={() => setNewFolderOpen((v) => !v)}
              className={secondaryBtnClass}
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>New Folder</span>
            </button>
            <button type="button" onClick={() => startNewDoc("txt")} className={secondaryBtnClass}>
              <Plus className="w-3.5 h-3.5" />
              <span>New .txt</span>
            </button>
            <button type="button" onClick={() => startNewDoc("md")} className={secondaryBtnClass}>
              <Plus className="w-3.5 h-3.5" />
              <span>New .md</span>
            </button>
          </div>
        }
      >
        {newFolderOpen && (
          <form
            onSubmit={handleCreateFolder}
            className="mb-4 p-3.5 rounded-[12px] border border-[var(--os-separator)] bg-black/[0.03] dark:bg-white/[0.04] flex flex-wrap items-end gap-3"
          >
            <FieldLabel label="Folder Name">
              <input
                type="text"
                required
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Notes"
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Parent Folder (optional)">
              <select
                value={newFolderParentId}
                onChange={(e) => setNewFolderParentId(e.target.value)}
                className={inputClass}
              >
                <option value="">Top-Level Sidebar Location</option>
                {folders
                  .filter((f) => !f.parentId)
                  .map((f) => (
                    <option key={f.id} value={f.id}>
                      Inside {f.name}
                    </option>
                  ))}
              </select>
            </FieldLabel>
            <button type="submit" disabled={saving} className={primaryBtnClass}>
              Create Folder
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Folders Column */}
          <div className="lg:col-span-4 rounded-[12px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] p-2.5 space-y-1 max-h-[380px] overflow-y-auto os-scroll">
            <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
              Finder Folders
            </div>
            {folders.map((f) => {
              const active = f.id === selectedFolderId;
              const isChild = Boolean(f.parentId);
              const isLocked = Boolean(f.isLocked || f.locationType === "locked");
              const count = documents.filter((d) => d.folderId === f.id).length;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedFolderId(f.id)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[9px] text-[12.5px] text-left transition-colors cursor-pointer ${
                    isChild ? "pl-6" : ""
                  } ${
                    active
                      ? "bg-[var(--accent-primary)] text-white font-semibold"
                      : "hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {isLocked ? (
                      <Lock className={`w-4 h-4 shrink-0 ${active ? "text-white" : "text-amber-500"}`} />
                    ) : (
                      <Folder className="w-4 h-4 shrink-0" />
                    )}
                    <span className="truncate">{f.name}</span>
                  </span>
                  <span className={`text-[11px] flex items-center gap-1.5 ${active ? "text-white/80" : "text-[var(--text-tertiary)]"}`}>
                    {isLocked && (
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${active ? "bg-white/20 text-white" : "bg-amber-500/15 text-amber-600 dark:text-amber-300"}`}>
                        Locked
                      </span>
                    )}
                    <span>{count}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Files Table & Upload Dropzone */}
          <div
            onDragOver={(e) => {
              if (e.dataTransfer?.types?.includes("Files")) {
                e.preventDefault();
                setDragOverUpload(true);
              }
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                setDragOverUpload(false);
              }
            }}
            onDrop={(e) => {
              e.preventDefault();
              setDragOverUpload(false);
              if (e.dataTransfer?.files?.length) {
                handleUploadFiles(e.dataTransfer.files);
              }
            }}
            className={`lg:col-span-8 rounded-[12px] border overflow-hidden flex flex-col relative transition-colors ${
              dragOverUpload
                ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/5"
                : "border-[var(--os-separator)]"
            }`}
          >
            {isSelectedFolderLocked && (
              <div className="px-3.5 py-2.5 border-b border-[var(--os-separator)] bg-amber-500/[0.07] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[12px]">
                  <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0" />
                  <span className="font-semibold">Password-Protected Locked Folder</span>
                  <span className="text-[11px] text-[var(--text-secondary)] hidden sm:inline">
                    · Files uploaded here stay hidden until unlocked with password
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={publishUploadsNow}
                      onChange={(e) => setPublishUploadsNow(e.target.checked)}
                      className="rounded accent-[var(--accent-primary)]"
                    />
                    <span>Publish immediately</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setLockSettingsOpen((v) => !v)}
                    className={secondaryBtnClass}
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{lockSettingsOpen ? "Hide Password Settings" : "Password Settings"}</span>
                  </button>
                </div>
              </div>
            )}

            {isSelectedFolderLocked && lockSettingsOpen && (
              <form
                onSubmit={handleSaveLockSettings}
                className="p-3.5 border-b border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] space-y-3"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <FieldLabel label="New Folder Password (leave blank to keep current)">
                    <div className="relative">
                      <input
                        type={showLockPassword ? "text" : "password"}
                        value={newLockPassword}
                        onChange={(e) => setNewLockPassword(e.target.value)}
                        placeholder="Enter new password (min 4 chars)..."
                        className={`${inputClass} pr-9`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowLockPassword((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100"
                        title={showLockPassword ? "Hide" : "Show"}
                      >
                        {showLockPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </FieldLabel>
                  <FieldLabel label="Optional Password Hint">
                    <input
                      type="text"
                      value={lockHint}
                      onChange={(e) => setLockHint(e.target.value)}
                      placeholder="Optional hint shown on lock prompt..."
                      className={inputClass}
                    />
                  </FieldLabel>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <ToggleSwitch
                    checked={lockEnabled}
                    onChange={setLockEnabled}
                    label="Enable Locked Folder Access"
                    description="When disabled, visitors cannot unlock this folder"
                  />
                  <button type="submit" disabled={savingLockSettings} className={primaryBtnClass}>
                    {savingLockSettings ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    <span>Save Lock Settings</span>
                  </button>
                </div>
              </form>
            )}

            <div className="px-3.5 py-2 border-b border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] grid grid-cols-12">
              <span className="col-span-5">Name</span>
              <span className="col-span-2">Type</span>
              <span className="col-span-2">State</span>
              <span className="col-span-3 text-right">Actions</span>
            </div>
            <div className="divide-y divide-[var(--os-separator)] max-h-[340px] overflow-y-auto os-scroll">
              {folderDocs.length === 0 ? (
                <div className="p-8 text-center text-[12.5px] text-[var(--text-secondary)] space-y-2">
                  <div>
                    This folder has no documents yet. Upload PDFs, images, or docs, or create a new text/Markdown file.
                  </div>
                  <button
                    type="button"
                    onClick={() => uploadInputRef.current?.click()}
                    className={secondaryBtnClass}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload PDF / Image / Doc</span>
                  </button>
                </div>
              ) : (
                folderDocs.map((doc, idx) => {
                  const isSelected = doc.id === selectedDocId;
                  const hasPendingDraft = doc.status === "draft" || doc.draftContent !== doc.publishedContent;
                  return (
                    <div
                      key={doc.id}
                      className={`px-3.5 py-2.5 grid grid-cols-12 items-center gap-2 text-[12.5px] ${
                        isSelected ? "bg-[var(--accent-primary)]/10" : "hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => openDocForEdit(doc)}
                        className="col-span-5 flex items-center gap-2 min-w-0 text-left font-medium hover:text-[var(--accent-primary)] cursor-pointer"
                      >
                        {doc.fileType === "md" ? (
                          <FileCode className="w-4 h-4 text-sky-500 shrink-0" />
                        ) : doc.fileType === "img" ? (
                          <ImageIcon className="w-4 h-4 text-emerald-500 shrink-0" />
                        ) : doc.fileType === "pdf" ? (
                          <FileText className="w-4 h-4 text-rose-500 shrink-0" />
                        ) : doc.fileType === "url" ? (
                          <Link2 className="w-4 h-4 text-indigo-500 shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                        )}
                        <span className="truncate">{doc.name}</span>
                      </button>
                      <span className="col-span-2 uppercase text-[11px] text-[var(--text-secondary)] truncate">
                        {doc.fileType}
                        {doc.fileSize ? ` · ${formatFileBytes(doc.fileSize)}` : ""}
                      </span>
                      <span className="col-span-2">
                        <StatusBadge tone={hasPendingDraft ? "warning" : doc.visible ? "success" : "neutral"}>
                          {hasPendingDraft ? "Draft" : doc.visible ? "Live" : "Hidden"}
                        </StatusBadge>
                      </span>
                      <div className="col-span-3 flex items-center justify-end gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveDocOrder(idx, -1)}
                          className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-30"
                          title="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === folderDocs.length - 1}
                          onClick={() => moveDocOrder(idx, 1)}
                          className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-30"
                          title="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateDoc(doc)}
                          className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10"
                          title="Duplicate file"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(doc)}
                          className="p-1 rounded hover:bg-rose-500/20 text-rose-500"
                          title="Delete file"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </AdminCard>

      {/* Document Editor & Live Preview */}
      {docForm && (
        <AdminCard
          title={`Editing: ${docForm.name}`}
          subtitle="Draft edits stay private until you publish this document or run global Publish"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {dirty && <StatusBadge tone="warning">Unsaved</StatusBadge>}
              <button
                type="button"
                onClick={() => setShowPreview((v) => !v)}
                className={secondaryBtnClass}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{showPreview ? "Hide Preview" : "Live Preview"}</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveDocument(false)}
                className={secondaryBtnClass}
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>Save Draft</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveDocument(true)}
                className={primaryBtnClass}
              >
                <Rocket className="w-3.5 h-3.5" />
                <span>Publish File</span>
              </button>
            </div>
          }
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <FieldLabel label="Filename (Rename)" required>
              <input
                type="text"
                value={docForm.name}
                onChange={(e) => {
                  setDocForm({ ...docForm, name: e.target.value });
                  setDirty(true);
                }}
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Folder Location (Move)">
              <select
                value={docForm.folderId}
                onChange={(e) => {
                  setDocForm({ ...docForm, folderId: e.target.value });
                  setDirty(true);
                }}
                className={inputClass}
              >
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </FieldLabel>
            <FieldLabel label="File Type">
              <select
                value={docForm.fileType}
                onChange={(e) => {
                  setDocForm({ ...docForm, fileType: e.target.value as FinderDocument["fileType"] });
                  setDirty(true);
                }}
                className={inputClass}
              >
                <option value="txt">Plain Text (.txt)</option>
                <option value="md">Markdown (.md)</option>
                <option value="json">Structured JSON (.json)</option>
                <option value="url">Web / Portfolio Link (.url)</option>
                <option value="img">Image Reference (.png)</option>
                <option value="pdf">PDF Reference (.pdf)</option>
              </select>
            </FieldLabel>
            <FieldLabel label="Document Subtitle / Header">
              <input
                type="text"
                value={docForm.subtitle}
                onChange={(e) => {
                  setDocForm({ ...docForm, subtitle: e.target.value });
                  setDirty(true);
                }}
                className={inputClass}
              />
            </FieldLabel>
          </div>

          {docForm.fileType === "url" && (
            <div className="mb-4">
              <FieldLabel label="Target URL (https:// or portfolio://)">
                <input
                  type="text"
                  value={docForm.urlHref}
                  onChange={(e) => {
                    setDocForm({ ...docForm, urlHref: e.target.value });
                    setDirty(true);
                  }}
                  className={inputClass}
                />
              </FieldLabel>
            </div>
          )}

          {docForm.fileType === "img" && (
            <div className="mb-4 space-y-3">
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[220px]">
                  <FieldLabel label="Image URL">
                    <input
                      type="text"
                      value={docForm.imageUrl}
                      onChange={(e) => {
                        setDocForm({ ...docForm, imageUrl: e.target.value, previewUrl: e.target.value });
                        setDirty(true);
                      }}
                      className={inputClass}
                    />
                  </FieldLabel>
                </div>
                {!folders.find((f) => f.id === docForm.folderId)?.isLocked && (
                  <button
                    type="button"
                    onClick={() => setMediaPickerOpen(true)}
                    className={secondaryBtnClass}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Pick from Media Library</span>
                  </button>
                )}
              </div>
              {showPreview && (docForm.previewUrl || docForm.imageUrl) && (
                <div className="rounded-[12px] border border-[var(--os-separator)] bg-black/[0.03] dark:bg-white/[0.03] p-4 flex items-center justify-center">
                  <img
                    src={docForm.previewUrl || docForm.imageUrl}
                    alt={docForm.name}
                    className="max-h-[320px] w-auto object-contain rounded-[10px] shadow"
                  />
                </div>
              )}
            </div>
          )}

          {docForm.fileType === "pdf" && (
            <div className="mb-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] text-[var(--text-secondary)]">
                  {docForm.hasStoredFile
                    ? "Stored securely in CMS storage"
                    : docForm.urlHref || "PDF Document"}
                </span>
                {(docForm.previewUrl || docForm.urlHref) && (
                  <div className="flex items-center gap-2">
                    <a
                      href={docForm.previewUrl || docForm.urlHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={secondaryBtnClass}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open PDF</span>
                    </a>
                    <a
                      href={`${docForm.previewUrl || docForm.urlHref}${
                        (docForm.previewUrl || docForm.urlHref).includes("?") ? "&" : "?"
                      }download=1`}
                      download={docForm.name}
                      className={secondaryBtnClass}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </a>
                  </div>
                )}
              </div>
              {showPreview && (docForm.previewUrl || docForm.urlHref) && (
                <iframe
                  src={`${docForm.previewUrl || docForm.urlHref}#view=FitH`}
                  title={docForm.name}
                  className="w-full h-[380px] rounded-[12px] border border-[var(--os-separator)] bg-white"
                />
              )}
            </div>
          )}

          {(docForm.fileType === "txt" || docForm.fileType === "md" || docForm.fileType === "json") && (
            <div className="space-y-3">
              {docForm.fileType === "md" && (
                <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-[10px] border border-[var(--os-separator)] bg-black/[0.03] dark:bg-white/[0.04]">
                  <button type="button" onClick={() => insertFormatting("## ", "")} className={secondaryBtnClass} title="Heading">
                    <Heading2 className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => insertFormatting("**", "**")} className={secondaryBtnClass} title="Bold">
                    <Bold className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => insertFormatting("*", "*")} className={secondaryBtnClass} title="Italic">
                    <Italic className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => insertFormatting("- ", "")} className={secondaryBtnClass} title="Bullet List">
                    <List className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => insertFormatting("[", "](https://)")} className={secondaryBtnClass} title="Link">
                    <Link2 className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => insertFormatting("```\n", "\n```")} className={secondaryBtnClass} title="Code Block">
                    <Code className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className={`grid gap-4 ${showPreview ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"}`}>
                <div className="space-y-1.5">
                  <textarea
                    ref={textareaRef}
                    rows={14}
                    value={docForm.draftContent}
                    onChange={(e) => {
                      setDocForm({ ...docForm, draftContent: e.target.value });
                      setDirty(true);
                    }}
                    spellCheck={docForm.fileType !== "json"}
                    className={`${inputClass} font-mono text-[12.5px] leading-relaxed resize-y min-h-[280px]`}
                    placeholder="Write document contents here..."
                  />
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-tertiary)]">
                    <span>
                      {wordCount} words · {charCount} characters
                    </span>
                    <span>Status: {docForm.status}</span>
                  </div>
                </div>

                {showPreview && (
                  <div className="rounded-[12px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.02] p-4 min-h-[280px] max-h-[380px] overflow-y-auto os-scroll">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-2">
                      Sanitized Finder Preview
                    </div>
                    {docForm.subtitle && (
                      <h4 className="text-[15.5px] font-bold mb-2">{docForm.subtitle}</h4>
                    )}
                    {docForm.fileType === "md" ? (
                      <SafeMarkdownView content={docForm.draftContent} />
                    ) : (
                      <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed">
                        {docForm.draftContent || "Empty document."}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="mt-4 pt-3 border-t border-[var(--os-separator)]">
            <ToggleSwitch
              checked={docForm.visible}
              onChange={(visible) => {
                setDocForm({ ...docForm, visible });
                setDirty(true);
              }}
              label="Visible in Public Finder"
              description="Uncheck to hide this document from visitors while keeping it in your workspace"
            />
          </div>
        </AdminCard>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Finder Document"
        description={`Delete "${deleteTarget?.name}" from Finder? You can restore it from Version History if needed.`}
        confirmLabel="Delete File"
        danger
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <MediaPickerModal
        open={mediaPickerOpen}
        title="Pick Image for Finder Document"
        onClose={() => setMediaPickerOpen(false)}
        onSelect={(publicUrl) => {
          if (!docForm) return;
          setDocForm({ ...docForm, imageUrl: publicUrl, previewUrl: publicUrl });
          setDirty(true);
        }}
      />
    </div>
  );
}
