import { useDesktopStore } from "../../store/desktopStore";
import WindowFrame from "./WindowFrame";

export function TextFileWindow() {
  const data = useDesktopStore((s) => s.windows.txtfile?.data);

  return (
    <WindowFrame
      windowId="txtfile"
      title={data?.name || "Document.txt"}
      widthClass="w-[min(92vw,520px)]"
      initialPosition={{ top: 108, left: 200 }}
    >
      <div className="p-6 os-scroll overflow-y-auto max-h-[60vh] group-data-[maximized=true]/win:max-h-none flex-1 space-y-3">
        {data?.subtitle && (
          <h3 className="text-[16px] font-bold leading-snug">{data.subtitle}</h3>
        )}
        <div className="space-y-2.5 text-[13px] leading-relaxed opacity-85">
          {(data?.description || ["No document selected."]).map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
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
