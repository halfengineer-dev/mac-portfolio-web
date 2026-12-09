import { useDesktopStore } from "../../store/desktopStore";
import { useCmsStore } from "../../store/cmsStore";
import { SafeMarkdownView } from "../../utils/safeMarkdown";
import WindowFrame from "./WindowFrame";

export function TextFileWindow() {
  const data = useDesktopStore((s) => s.windows.txtfile?.data);
  const cmsDocs = useCmsStore((s) => s.data.finder?.documents);

  const liveDoc =
    data && Array.isArray(cmsDocs)
      ? cmsDocs.find((d) => (data.id && d.id === data.id) || (data.slug && d.slug === data.slug))
      : null;

  const doc = liveDoc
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

  return (
    <WindowFrame
      windowId="txtfile"
      title={doc?.name || "Document.txt"}
      widthClass="w-[min(92vw,560px)]"
      initialPosition={{ top: 108, left: 200 }}
    >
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
    </WindowFrame>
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
