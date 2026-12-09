import { useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Printer,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { portfolioResources } from "../config/portfolioResources.js";
import { useSafariStore } from "../store/safariStore.js";
import { useCmsStore } from "../../../store/cmsStore";

export default function SafariResumeViewer({ tab }) {
  const startDownload = useSafariStore((s) => s.startDownload);
  const toggleSidebar = useSafariStore((s) => s.toggleSidebar);
  const cmsResume = useCmsStore((s) => s.data.activeResume);
  const cmsVersion = useCmsStore((s) => s.data.publishedVersion);

  const rawPdfUrl =
    tab?.url && tab.url !== "portfolio://resume"
      ? tab.url
      : cmsResume?.publicUrl || portfolioResources.resume.url;
  const cacheToken = cmsResume?.id || String(cmsVersion || "1");
  const pdfUrl = rawPdfUrl.startsWith("/")
    ? `${rawPdfUrl}${rawPdfUrl.includes("?") ? "&" : "?"}v=${encodeURIComponent(cacheToken)}`
    : rawPdfUrl;
  const downloadFilename =
    cmsResume?.displayName ||
    cmsResume?.originalFilename ||
    portfolioResources.resume.downloadFilename;

  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [pdfFailed, setPdfFailed] = useState(false);
  const iframeRef = useRef(null);

  const handleDownload = () => {
    startDownload(pdfUrl, downloadFilename);
    toggleSidebar("downloads");
  };

  const handlePrint = () => {
    try {
      const win = iframeRef.current?.contentWindow;
      if (win && typeof win.print === "function") {
        win.focus();
        win.print();
        return;
      }
    } catch {
      // Cross-origin or browser PDF plugin restriction fallback below
    }
    window.open(pdfUrl, "_blank", "noopener,noreferrer");
  };

  const pdfSrc = `${pdfUrl}#page=${page}&zoom=${Math.round(zoom * 100)}&view=FitH`;

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#525659] text-white">
      {/* Safari Built-in PDF Viewer Control Strip */}
      <div className="h-10 px-3 bg-[#323639] border-b border-white/10 flex items-center justify-between gap-2 text-[12px] shrink-0 overflow-x-auto os-scroll">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-4 h-4 text-[#ff6961] shrink-0" />
          <span className="font-medium truncate">
            {downloadFilename}
          </span>
        </div>

        {/* Page & Zoom Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-0.5 bg-black/25 rounded-[7px] px-1 py-0.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              aria-label="Previous page"
              className="p-1 rounded hover:bg-white/10 disabled:opacity-35"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-[11px] tabular-nums">Page {page}</span>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              aria-label="Next page"
              className="p-1 rounded hover:bg-white/10"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-0.5 bg-black/25 rounded-[7px] px-1 py-0.5">
            <button
              type="button"
              onClick={() =>
                setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))
              }
              aria-label="Zoom out PDF"
              className="p-1 rounded hover:bg-white/10"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-[11px] tabular-nums w-11 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() =>
                setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))
              }
              aria-label="Zoom in PDF"
              className="p-1 rounded hover:bg-white/10"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              title="Reset zoom"
              aria-label="Reset PDF zoom"
              className="p-1 rounded hover:bg-white/10"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Download, Print & External Open */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handlePrint}
            title="Print Resume"
            className="px-2.5 py-1 rounded-[7px] bg-white/10 hover:bg-white/18 flex items-center gap-1 text-[11.5px] font-medium"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Print</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            title="Download Resume PDF"
            className="px-2.5 py-1 rounded-[7px] bg-[#0a84ff] hover:brightness-110 flex items-center gap-1 text-[11.5px] font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download</span>
          </button>
          <a
            href={pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Open PDF in new browser tab"
            className="p-1.5 rounded-[7px] bg-white/10 hover:bg-white/18"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Scrollable Embedded PDF Document Viewport */}
      <div className="flex-1 overflow-auto os-scroll flex justify-center p-2 sm:p-4">
        {pdfFailed ? (
          <div className="max-w-md my-auto p-6 rounded-[14px] bg-[#323639] border border-white/10 text-center space-y-3">
            <FileText className="w-9 h-9 mx-auto text-[#ff6961]" />
            <h3 className="text-[15px] font-bold">
              Inline PDF Viewer Unavailable on This Device
            </h3>
            <p className="text-[12.5px] text-white/75">
              Your browser does not support inline PDF embedding here. Download or open
              the PDF directly to view {portfolioResources.resume.title}.
            </p>
            <div className="flex justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleDownload}
                className="px-4 py-2 rounded-[9px] bg-[#0a84ff] text-white text-[12px] font-semibold"
              >
                Download PDF
              </button>
              <a
                href={pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-[9px] bg-white/15 text-[12px] font-medium"
              >
                Open PDF
              </a>
            </div>
          </div>
        ) : (
          <div
            style={{
              width: `${Math.round(100 * zoom)}%`,
              minWidth: "100%",
              minHeight: "100%",
            }}
            className="bg-white rounded-[6px] shadow-2xl overflow-hidden flex flex-col"
          >
            <iframe
              ref={iframeRef}
              key={`${pdfSrc}-${zoom}`}
              src={pdfSrc}
              title={portfolioResources.resume.title}
              onError={() => setPdfFailed(true)}
              className="w-full flex-1 min-h-[540px] border-0"
            />
          </div>
        )}
      </div>
    </div>
  );
}
