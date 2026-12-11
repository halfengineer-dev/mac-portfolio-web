import { useCallback, useEffect, useState } from "react";
import { Check, Code2, Download, ExternalLink, Eye, Lock, Save } from "lucide-react";
import { useFinderStore } from "../../applications/finder/store/finderStore.js";
import { useCmsStore } from "../../store/cmsStore";
import { useDesktopStore } from "../../store/desktopStore";
import { SafeMarkdownView } from "../../utils/safeMarkdown";
import WindowFrame from "./WindowFrame";

function TextFileWindowInner({ doc, rawText, finderNode, isVisitorEditable }) {
  const focusedWindowId = useDesktopStore((s) => s.focusedWindowId);
  const showToast = useDesktopStore((s) => s.showToast);
  const saveVisitorFileContent = useFinderStore((s) => s.saveVisitorFileContent);

  const [draftText, setDraftText] = useState(rawText);
  const [dirty, setDirty] = useState(false);
  const [viewTab, setViewTab] = useState("edit");
  const [savedNotice, setSavedNotice] = useState(false);

  const jsonError = (() => {
    if (doc?.fileType !== "json" || !draftText.trim()) return null;
    try {
      JSON.parse(draftText);
      return null;
    } catch (err) {
      return err?.message || "Invalid JSON";
    }
  })();

  const handleSave = useCallback(async () => {
    if (!isVisitorEditable || !finderNode) return;
    const res = await saveVisitorFileContent(finderNode.id, draftText);
    if (!res?.error) {
      setDirty(false);
      setSavedNotice(true);
      showToast("Saved", `${finderNode.name} saved to browser storage.`);
      setTimeout(() => setSavedNotice(false), 1800);
    }
  }, [isVisitorEditable, finderNode, saveVisitorFileContent, draftText, showToast]);

  useEffect(() => {
    if (!isVisitorEditable) return undefined;
    const onKeyDown = (e) => {
      if (focusedWindowId !== "txtfile") return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isVisitorEditable, focusedWindowId, handleSave]);

  const handleDownload = () => {
    const content = isVisitorEditable ? draftText : rawText;
    const blob = new Blob([content || ""], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = doc?.name || "document.txt";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <WindowFrame
      windowId="txtfile"
      title={`${doc?.name || "Document.txt"}${dirty ? " — Edited" : ""}`}
      widthClass="w-[min(94vw,640px)]"
      initialPosition={{ top: 96, left: 185 }}
    >
      <div className="h-10 px-3.5 border-b border-[var(--os-separator)] flex items-center justify-between gap-2 bg-black/[0.02] dark:bg-white/[0.02] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {isVisitorEditable ? (
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--accent-primary)]/14 text-[var(--accent-primary)]">
              TextEdit · Editable
            </span>
          ) : (
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-black/6 dark:bg-white/10 opacity-75 inline-flex items-center gap-1">
              <Lock className="w-3 h-3" />
              Read-Only Portfolio Document
            </span>
          )}
          {jsonError && (
            <span className="text-[11px] text-rose-500 truncate">Invalid JSON</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isVisitorEditable && doc?.fileType === "md" && (
            <div className="inline-flex rounded-[7px] bg-black/6 dark:bg-white/10 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setViewTab("edit")}
                className={`px-2 py-0.5 rounded-[5px] inline-flex items-center gap-1 ${
                  viewTab === "edit" ? "bg-white dark:bg-white/20 shadow-xs font-medium" : "opacity-70"
                }`}
              >
                <Code2 className="w-3 h-3" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setViewTab("preview")}
                className={`px-2 py-0.5 rounded-[5px] inline-flex items-center gap-1 ${
                  viewTab === "preview" ? "bg-white dark:bg-white/20 shadow-xs font-medium" : "opacity-70"
                }`}
              >
                <Eye className="w-3 h-3" />
                <span>Preview</span>
              </button>
            </div>
          )}

          {doc && (
            <button
              type="button"
              onClick={handleDownload}
              className="px-2.5 py-1 rounded-[7px] bg-black/6 dark:bg-white/10 hover:bg-black/12 text-[11.5px] font-medium inline-flex items-center gap-1"
            >
              <Download className="w-3 h-3" />
              <span>Export</span>
            </button>
          )}

          {isVisitorEditable && (
            <button
              type="button"
              onClick={handleSave}
              disabled={!dirty && !savedNotice}
              className="px-2.5 py-1 rounded-[7px] bg-[var(--accent-primary)] text-white text-[11.5px] font-medium inline-flex items-center gap-1 disabled:opacity-45"
            >
              {savedNotice ? <Check className="w-3 h-3" /> : <Save className="w-3 h-3" />}
              <span>{savedNotice ? "Saved" : "Save"}</span>
            </button>
          )}
        </div>
      </div>

      {isVisitorEditable ? (
        viewTab === "preview" && doc?.fileType === "md" ? (
          <div className="p-6 os-scroll overflow-y-auto h-[55vh] group-data-[maximized=true]/win:h-full flex-1">
            <SafeMarkdownView content={draftText} />
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-[300px] h-[55vh] group-data-[maximized=true]/win:h-full">
            <textarea
              value={draftText}
              onChange={(e) => {
                setDraftText(e.target.value);
                setDirty(true);
              }}
              spellCheck={doc?.fileType !== "json"}
              placeholder="Start typing..."
              aria-label={`Edit ${doc?.name || "document"}`}
              className={`flex-1 w-full p-5 bg-transparent outline-none resize-none leading-relaxed os-scroll ${
                doc?.fileType === "json" || doc?.fileType === "md"
                  ? "font-mono text-[12.5px]"
                  : "font-sans text-[13px]"
              }`}
            />
            <div className="h-6 px-4 border-t border-[var(--os-separator)] flex items-center justify-between text-[11px] opacity-60 shrink-0">
              <span>
                {draftText.trim() ? draftText.trim().split(/\s+/).length : 0} words · {draftText.length} chars
              </span>
              <span>⌘S to save</span>
            </div>
          </div>
        )
      ) : (
        <div className="p-6 os-scroll overflow-y-auto max-h-[60vh] group-data-[maximized=true]/win:max-h-none flex-1 space-y-3">
          {doc?.subtitle && (
            <h3 className="text-[16px] font-bold leading-snug">{doc.subtitle}</h3>
          )}
          {doc?.fileType === "md" && rawText ? (
            <SafeMarkdownView content={rawText} />
          ) : rawText ? (
            <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed opacity-85">
              {rawText}
            </pre>
          ) : (
            <p className="text-[13px] leading-relaxed opacity-65">No document selected.</p>
          )}
        </div>
      )}
    </WindowFrame>
  );
}

export function TextFileWindow() {
  const data = useDesktopStore((s) => s.windows.txtfile?.data);
  const cmsDocs = useCmsStore((s) => s.data.finder?.documents);

  const finderNode = useFinderStore((s) =>
    data?.finderNodeId ? s.nodes[data.finderNodeId] : null
  );

  const liveDoc =
    data && Array.isArray(cmsDocs)
      ? cmsDocs.find((d) => (data.id && d.id === data.id) || (data.slug && d.slug === data.slug))
      : null;

  const isVisitorEditable = Boolean(
    finderNode && finderNode.origin === "visitor" && !finderNode.isReadOnly
  );

  const doc = finderNode
    ? {
        ...data,
        name: finderNode.name,
        subtitle: finderNode.subtitle || data?.subtitle,
        fileType: finderNode.fileType || data?.fileType,
        content: finderNode.content ?? data?.content ?? "",
      }
    : liveDoc
    ? {
        ...data,
        name: liveDoc.name || data.name,
        subtitle: liveDoc.subtitle || data.subtitle,
        fileType: liveDoc.fileType || data.fileType,
        content: liveDoc.content || liveDoc.publishedContent || data.content,
      }
    : data;

  const rawText =
    typeof doc?.content === "string" && doc.content.length > 0
      ? doc.content
      : (doc?.description || []).join("\n\n");

  const docKey = `${finderNode?.id || data?.id || data?.name || "empty"}-${rawText.length}`;

  return (
    <TextFileWindowInner
      key={docKey}
      doc={doc}
      rawText={rawText}
      finderNode={finderNode}
      isVisitorEditable={isVisitorEditable}
    />
  );
}

export function ImageFileWindow() {
  const data = useDesktopStore((s) => s.windows.imgfile?.data);

  return (
    <WindowFrame
      windowId="imgfile"
      title={data?.name || "Image Preview"}
      widthClass="w-[min(94vw,620px)]"
      initialPosition={{ top: 96, left: 170 }}
    >
      <div className="p-3 bg-black/5 dark:bg-black/30 flex items-center justify-center max-h-[65vh] group-data-[maximized=true]/win:max-h-none flex-1 overflow-hidden">
        {data?.imageUrl ? (
          <img
            src={data.imageUrl}
            alt={data.name || "Preview"}
            className="max-h-[60vh] group-data-[maximized=true]/win:max-h-[85vh] w-auto object-contain rounded-lg"
          />
        ) : (
          <p className="text-[13px] opacity-60 py-10">No image selected.</p>
        )}
      </div>
    </WindowFrame>
  );
}

export function PdfFileWindow() {
  const data = useDesktopStore((s) => s.windows.pdffile?.data);
  const pdfUrl = data?.pdfUrl || data?.assetUrl || data?.href || "";
  const filename = data?.name || "Document.pdf";
  const downloadUrl = pdfUrl
    ? `${pdfUrl}${pdfUrl.includes("?") ? "&" : "?"}download=1`
    : "";

  return (
    <WindowFrame
      windowId="pdffile"
      title={`Preview — ${filename}`}
      widthClass="w-[min(94vw,780px)]"
      initialPosition={{ top: 64, left: 155 }}
    >
      <div className="px-4 py-2 border-b border-[var(--os-separator)] flex flex-wrap items-center justify-between gap-2 bg-black/[0.02] dark:bg-white/[0.02] shrink-0">
        <span className="text-[12px] opacity-75 truncate font-medium">
          {filename}
          {data?.subtitle ? ` · ${data.subtitle}` : ""}
        </span>
        {pdfUrl && (
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 rounded-[7px] bg-black/7 dark:bg-white/12 hover:bg-black/12 text-[11.5px] font-medium flex items-center gap-1"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Open PDF</span>
            </a>
            <a
              href={downloadUrl}
              download={filename}
              className="px-2.5 py-1 rounded-[7px] bg-[#007aff] text-white hover:opacity-95 text-[11.5px] font-medium flex items-center gap-1"
            >
              <Download className="w-3 h-3" />
              <span>Download</span>
            </a>
          </div>
        )}
      </div>

      {pdfUrl ? (
        <div className="flex-1 min-h-0 flex flex-col bg-neutral-100 dark:bg-[#1a1d26]">
          <iframe
            key={pdfUrl}
            src={`${pdfUrl}#view=FitH`}
            title={filename}
            className="w-full h-[65vh] min-h-[420px] group-data-[maximized=true]/win:h-full flex-1 border-0"
          />
        </div>
      ) : (
        <div className="p-10 text-center text-[13px] opacity-65">No PDF selected.</div>
      )}
    </WindowFrame>
  );
}
