import { useState } from "react";
import { gallery, photosLinks } from "#constants";
import { useDesktopStore } from "../../store/desktopStore";
import { useCmsStore } from "../../store/cmsStore";
import WindowFrame from "./WindowFrame";

export default function PhotosWindow() {
  const [selectedCat, setSelectedCat] = useState("Library");
  const openWindow = useDesktopStore((s) => s.openWindow);
  const cmsGallery = useCmsStore((s) => s.data.gallery);
  const sourceGallery = cmsGallery?.length > 0 ? cmsGallery : gallery;

  const filtered =
    selectedCat === "Library"
      ? sourceGallery
      : sourceGallery.filter((g) => g.category === selectedCat);

  const items = filtered.length > 0 ? filtered : sourceGallery;

  return (
    <WindowFrame
      windowId="photos"
      title="Photos — Work Gallery"
      widthClass="w-[min(94vw,700px)]"
      initialPosition={{ top: 86, left: 160 }}
    >
      <div className="flex flex-col sm:flex-row flex-1 min-h-[320px] max-h-[65vh] group-data-[maximized=true]/win:max-h-none">
        <aside className="sm:w-48 m-2 sm:mr-0 rounded-[14px] border border-[var(--os-separator)] bg-[var(--surface-secondary)] backdrop-blur-md p-3 flex sm:flex-col gap-1 overflow-x-auto shrink-0">
          {photosLinks.map((link) => {
            const active = selectedCat === link.title;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => setSelectedCat(link.title)}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] text-[12.5px] font-medium whitespace-nowrap ${
                  active
                    ? "bg-[#007aff]/15 text-[#007aff]"
                    : "hover:bg-black/6 dark:hover:bg-white/10"
                }`}
              >
                <img src={link.icon} alt="" className="w-4 h-4 dark:invert opacity-75" />
                <span>{link.title}</span>
              </button>
            );
          })}
        </aside>

        <div className="flex-1 p-4 os-scroll overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                openWindow("imgfile", {
                  name: item.title,
                  imageUrl: item.img,
                })
              }
              className="group relative rounded-[12px] overflow-hidden border border-[var(--os-separator)] text-left"
            >
              <img
                src={item.img}
                alt={item.title}
                className="w-full h-44 object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="px-3 py-2 text-[12px] font-medium bg-black/[0.02] dark:bg-white/[0.03]">
                {item.title}
              </div>
            </button>
          ))}
        </div>
      </div>
    </WindowFrame>
  );
}
