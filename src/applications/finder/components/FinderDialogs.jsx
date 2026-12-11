import { useState } from "react";
import { AlertTriangle, FileText, X } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore.js";
import { useFinderStore } from "../store/finderStore.js";

export function FinderConflictDialog() {
  const conflictDialog = useFinderStore((s) => s.conflictDialog);
  const resolveConflict = useFinderStore((s) => s.resolveConflict);

  if (!conflictDialog) return null;

  const first = conflictDialog.conflictingItems?.[0];
  const count = conflictDialog.conflictingItems?.length || 1;
  const canReplace = !(
    conflictDialog.mode === "upload" &&
    Array.isArray(conflictDialog.pendingUploads) &&
    conflictDialog.pendingUploads.some((p) => p.existingIsSystem)
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Replace or Keep Both"
      className="fixed inset-0 z-[9650] bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="tahoe-glass-elevated w-[min(92vw,420px)] rounded-[18px] p-5 shadow-2xl border border-white/25 space-y-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 text-amber-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-[14px] font-bold">
              {count === 1
                ? `An item named "${first?.name}" already exists in this location.`
                : `${count} items already exist in this location.`}
            </h3>
            <p className="text-[12px] opacity-75">
              {canReplace
                ? `Do you want to replace the existing item${count > 1 ? "s" : ""}, keep both, or skip?`
                : `The existing item belongs to the portfolio archive. Choose Keep Both to add yours alongside it.`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => resolveConflict("cancel")}
            className="px-3 py-1.5 rounded-[8px] bg-black/7 dark:bg-white/10 text-[12px] font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => resolveConflict("skip")}
            className="px-3 py-1.5 rounded-[8px] bg-black/7 dark:bg-white/10 text-[12px] font-medium"
          >
            Skip
          </button>
          <button
            type="button"
            onClick={() => resolveConflict("keepBoth")}
            className={`px-3 py-1.5 rounded-[8px] text-[12px] font-medium ${
              canReplace ? "bg-black/7 dark:bg-white/10" : "bg-[var(--accent-primary)] text-white"
            }`}
          >
            Keep Both
          </button>
          {canReplace && (
            <button
              type="button"
              onClick={() => resolveConflict("replace")}
              className="px-3 py-1.5 rounded-[8px] bg-[var(--accent-primary)] text-white text-[12px] font-medium"
            >
              Replace
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function FinderConfirmDialog() {
  const confirmDialog = useFinderStore((s) => s.confirmDialog);
  const confirmPendingDialog = useFinderStore((s) => s.confirmPendingDialog);
  const cancelConfirmDialog = useFinderStore((s) => s.cancelConfirmDialog);

  if (!confirmDialog) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={confirmDialog.title}
      className="fixed inset-0 z-[9650] bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="tahoe-glass-elevated w-[min(92vw,400px)] rounded-[18px] p-5 shadow-2xl border border-white/25 space-y-4">
        <div className="space-y-1.5">
          <h3 className="text-[14px] font-bold">{confirmDialog.title}</h3>
          <p className="text-[12px] opacity-75">{confirmDialog.message}</p>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={cancelConfirmDialog}
            className="px-3 py-1.5 rounded-[8px] bg-black/7 dark:bg-white/10 text-[12px] font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirmPendingDialog}
            className={`px-3.5 py-1.5 rounded-[8px] text-[12px] font-medium text-white ${
              confirmDialog.danger ? "bg-rose-500 hover:bg-rose-600" : "bg-[var(--accent-primary)]"
            }`}
          >
            {confirmDialog.confirmLabel || "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function NewFileDialog() {
  const newFileModal = useFinderStore((s) => s.newFileModal);
  const closeNewFileModal = useFinderStore((s) => s.closeNewFileModal);
  const createNewFile = useFinderStore((s) => s.createNewFile);
  const openWindow = useDesktopStore((s) => s.openWindow);

  const [fileType, setFileType] = useState("md");
  const [name, setName] = useState("New Note.md");

  if (!newFileModal?.open) return null;

  const handleTypeChange = (nextType) => {
    setFileType(nextType);
    const stem = name.replace(/\.[^.]+$/, "") || "New Note";
    setName(`${stem}.${nextType}`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await createNewFile(newFileModal.windowId, {
      name: name.trim() || `untitled.${fileType}`,
      fileType,
      parentId: newFileModal.parentId,
    });
    if (res?.node) {
      openWindow("txtfile", {
        ...res.node,
        finderNodeId: res.node.id,
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="New Document"
      onClick={closeNewFileModal}
      className="fixed inset-0 z-[9600] bg-black/35 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="tahoe-glass-elevated w-[min(92vw,400px)] rounded-[16px] p-4 shadow-2xl border border-white/25 space-y-3.5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[var(--accent-primary)]" />
            <h3 className="text-[13.5px] font-bold">Create New Document</h3>
          </div>
          <button
            type="button"
            onClick={closeNewFileModal}
            aria-label="Close"
            className="p-1 rounded opacity-60 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: "txt", label: "Plain Text (.txt)" },
              { id: "md", label: "Markdown (.md)" },
              { id: "json", label: "JSON (.json)" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleTypeChange(opt.id)}
                className={`py-1.5 px-2 rounded-[8px] text-[11.5px] font-medium border transition-colors ${
                  fileType === opt.id
                    ? "bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]"
                    : "border-[var(--os-separator)] hover:bg-black/5 dark:hover:bg-white/8"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider opacity-60 mb-1">
              Filename
            </label>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-9 px-3 rounded-[9px] bg-black/6 dark:bg-white/10 border border-[var(--os-separator)] focus:border-[var(--accent-primary)] text-[13px] outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={closeNewFileModal}
              className="px-3 py-1.5 rounded-[8px] bg-black/7 dark:bg-white/10 text-[12px] font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-[8px] bg-[var(--accent-primary)] text-white text-[12px] font-medium"
            >
              Create &amp; Open
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
