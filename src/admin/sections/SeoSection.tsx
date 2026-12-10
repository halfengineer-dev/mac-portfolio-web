import React, { useEffect, useState } from "react";
import { Image as ImageIcon, Loader2, Save } from "lucide-react";
import { adminApi } from "../../services/cmsClient";
import type { SeoSettings } from "../../types/cms";
import {
  AdminCard,
  FieldLabel,
  ToggleSwitch,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "../components/AdminPrimitives";
import MediaPickerModal from "../components/MediaPickerModal";

export default function SeoSection({
  initialSeo,
  onSaved,
  onToast,
}: {
  initialSeo: SeoSettings;
  onSaved: () => Promise<void>;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const [seo, setSeo] = useState<SeoSettings>(initialSeo);
  const [saving, setSaving] = useState(false);
  const [pickerField, setPickerField] = useState<"ogImage" | "twitterImage" | "favicon" | null>(null);

  useEffect(() => {
    setSeo(initialSeo);
  }, [initialSeo]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.saveSeo(seo);
      await onSaved();
      onToast("success", "SEO & social sharing metadata saved.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to save SEO settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <AdminCard
        title="SEO & Social Sharing Metadata"
        subtitle="Dynamically updates page title, meta description, canonical link, Open Graph, and Twitter/X cards"
        actions={
          <button type="submit" disabled={saving} className={primaryBtnClass}>
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save SEO</span>
          </button>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FieldLabel label="Page Title" required>
            <input
              type="text"
              required
              value={seo.pageTitle}
              onChange={(e) => setSeo({ ...seo, pageTitle: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Site Name">
            <input
              type="text"
              value={seo.siteName}
              onChange={(e) => setSeo({ ...seo, siteName: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Canonical URL">
            <input
              type="url"
              value={seo.canonicalUrl}
              onChange={(e) => setSeo({ ...seo, canonicalUrl: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Favicon URL">
            <div className="flex gap-2">
              <input
                type="text"
                value={seo.favicon}
                onChange={(e) => setSeo({ ...seo, favicon: e.target.value })}
                className={inputClass}
              />
              <button type="button" onClick={() => setPickerField("favicon")} className={secondaryBtnClass}>
                <ImageIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          </FieldLabel>
        </div>

        <div className="space-y-4 mt-4">
          <FieldLabel label="Meta Description" hint={`${seo.metaDescription.length}/160 chars recommended`}>
            <textarea
              rows={2}
              value={seo.metaDescription}
              onChange={(e) => setSeo({ ...seo, metaDescription: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldLabel label="Open Graph Title">
              <input
                type="text"
                value={seo.ogTitle}
                onChange={(e) => setSeo({ ...seo, ogTitle: e.target.value })}
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Open Graph Image">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={seo.ogImage}
                  onChange={(e) => setSeo({ ...seo, ogImage: e.target.value })}
                  className={inputClass}
                />
                <button type="button" onClick={() => setPickerField("ogImage")} className={secondaryBtnClass}>
                  <ImageIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            </FieldLabel>
            <FieldLabel label="Open Graph Description">
              <textarea
                rows={2}
                value={seo.ogDescription}
                onChange={(e) => setSeo({ ...seo, ogDescription: e.target.value })}
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Twitter / X Card Image">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={seo.twitterImage}
                  onChange={(e) => setSeo({ ...seo, twitterImage: e.target.value })}
                  className={inputClass}
                />
                <button type="button" onClick={() => setPickerField("twitterImage")} className={secondaryBtnClass}>
                  <ImageIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            </FieldLabel>
          </div>
          <div className="divide-y divide-[var(--os-separator)]">
            <ToggleSwitch
              checked={seo.robotsIndex}
              onChange={(robotsIndex) => setSeo({ ...seo, robotsIndex })}
              label="Allow Search Engine Indexing (index)"
            />
            <ToggleSwitch
              checked={seo.robotsFollow}
              onChange={(robotsFollow) => setSeo({ ...seo, robotsFollow })}
              label="Allow Link Following (follow)"
            />
          </div>
        </div>
      </AdminCard>

      <AdminCard title="Search & Social Card Preview">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-4 rounded-[12px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.02] space-y-1">
            <div className="text-[11px] text-[var(--text-tertiary)]">{seo.canonicalUrl || "https://souravl.frpc.tech"}</div>
            <div className="text-[16px] font-semibold text-[#1a0dab] dark:text-[#8ab4f8]">{seo.pageTitle}</div>
            <p className="text-[12.5px] text-[var(--text-secondary)]">{seo.metaDescription}</p>
          </div>
          <div className="rounded-[12px] border border-[var(--os-separator)] overflow-hidden bg-black/[0.02] dark:bg-white/[0.02]">
            {seo.ogImage && (
              <img src={seo.ogImage} alt="OG preview" className="w-full h-36 object-cover border-b border-[var(--os-separator)]" />
            )}
            <div className="p-3">
              <div className="text-[11px] uppercase text-[var(--text-tertiary)]">{seo.siteName}</div>
              <div className="text-[13.5px] font-bold mt-0.5">{seo.ogTitle || seo.pageTitle}</div>
              <div className="text-[12px] text-[var(--text-secondary)] line-clamp-2 mt-0.5">{seo.ogDescription}</div>
            </div>
          </div>
        </div>
      </AdminCard>

      <MediaPickerModal
        open={Boolean(pickerField)}
        onClose={() => setPickerField(null)}
        onSelect={(url) => {
          if (pickerField) setSeo({ ...seo, [pickerField]: url });
        }}
      />
    </form>
  );
}
