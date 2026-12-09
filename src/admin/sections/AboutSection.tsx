import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Image as ImageIcon, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { adminApi } from "../../services/cmsClient";
import type { AboutBlock, AboutMeta } from "../../types/cms";
import {
  AdminCard,
  FieldLabel,
  StringListEditor,
  ToggleSwitch,
  dangerBtnClass,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "../components/AdminPrimitives";
import MediaPickerModal from "../components/MediaPickerModal";

export default function AboutSection({
  initialAbout,
  onSaved,
  onToast,
}: {
  initialAbout: { meta: AboutMeta; blocks: AboutBlock[] };
  onSaved: () => Promise<void>;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const [meta, setMeta] = useState<AboutMeta>(initialAbout.meta);
  const [blocks, setBlocks] = useState<AboutBlock[]>(initialAbout.blocks || []);
  const [saving, setSaving] = useState(false);
  const [pickerBlockIdx, setPickerBlockIdx] = useState<number | null>(null);

  useEffect(() => {
    setMeta(initialAbout.meta);
    setBlocks(initialAbout.blocks || []);
  }, [initialAbout]);

  const addBlock = () => {
    const id = `about-blk-${Date.now().toString(36)}`;
    setBlocks((prev) => [
      ...prev,
      {
        id,
        sectionKey: "custom",
        blockType: "paragraph",
        title: "New Section Block",
        content: { paragraphs: [""], bullets: [], links: [], imageUrl: null },
        displayOrder: prev.length,
        visible: true,
        status: "published",
      },
    ]);
  };

  const moveBlock = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= blocks.length) return;
    const copy = [...blocks];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    setBlocks(copy.map((b, i) => ({ ...b, displayOrder: i })));
  };

  const updateBlock = (idx: number, updates: Partial<AboutBlock>) => {
    setBlocks((prev) => prev.map((b, i) => (i === idx ? { ...b, ...updates } : b)));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await adminApi.saveAbout({ meta, blocks });
      await onSaved();
      onToast("success", "About Me content blocks saved.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to save About Me.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-bold">About Me Content Management</h2>
          <p className="text-[12px] text-[var(--text-secondary)]">
            Structured, XSS-safe biography and modular content blocks synchronized with Safari & About Me.
          </p>
        </div>
        <button type="button" onClick={handleSave} disabled={saving} className={primaryBtnClass}>
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          <span>Save Changes</span>
        </button>
      </div>

      <AdminCard title="About Overview & Highlights">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldLabel label="About Section Title">
              <input
                type="text"
                value={meta.sectionTitle || ""}
                onChange={(e) => setMeta({ ...meta, sectionTitle: e.target.value })}
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Education Summary">
              <input
                type="text"
                value={meta.educationSummary || ""}
                onChange={(e) => setMeta({ ...meta, educationSummary: e.target.value })}
                className={inputClass}
              />
            </FieldLabel>
          </div>
          <FieldLabel label="Short Introduction">
            <textarea
              rows={2}
              value={meta.shortIntroduction || ""}
              onChange={(e) => setMeta({ ...meta, shortIntroduction: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Detailed Biography">
            <textarea
              rows={4}
              value={meta.detailedBiography || ""}
              onChange={(e) => setMeta({ ...meta, detailedBiography: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Career Journey">
            <textarea
              rows={3}
              value={meta.careerJourney || ""}
              onChange={(e) => setMeta({ ...meta, careerJourney: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <StringListEditor
              label="Professional Interests"
              items={meta.professionalInterests || []}
              onChange={(professionalInterests) => setMeta({ ...meta, professionalInterests })}
            />
            <StringListEditor
              label="Personal Interests"
              items={meta.personalInterests || []}
              onChange={(personalInterests) => setMeta({ ...meta, personalInterests })}
            />
            <StringListEditor
              label="Achievements"
              items={meta.achievements || []}
              onChange={(achievements) => setMeta({ ...meta, achievements })}
            />
            <StringListEditor
              label="Certifications"
              items={meta.certifications || []}
              onChange={(certifications) => setMeta({ ...meta, certifications })}
            />
            <StringListEditor
              label="Languages"
              items={meta.languages || []}
              onChange={(languages) => setMeta({ ...meta, languages })}
            />
          </div>

          <FieldLabel label="Additional Information">
            <textarea
              rows={2}
              value={meta.additionalInfo || ""}
              onChange={(e) => setMeta({ ...meta, additionalInfo: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
        </div>
      </AdminCard>

      <AdminCard
        title="Modular Content Blocks"
        subtitle="Add, edit, reorder, or hide structured paragraphs, bullet lists, links, and images"
        actions={
          <button type="button" onClick={addBlock} className={secondaryBtnClass}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add Block</span>
          </button>
        }
      >
        <div className="space-y-4">
          {blocks.length === 0 ? (
            <p className="text-[13px] text-[var(--text-secondary)] text-center py-6">
              No content blocks yet. Click &ldquo;Add Block&rdquo; to create one.
            </p>
          ) : (
            blocks.map((blk, idx) => (
              <div
                key={blk.id}
                className="rounded-[14px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                    <input
                      type="text"
                      value={blk.title}
                      onChange={(e) => updateBlock(idx, { title: e.target.value })}
                      className={`${inputClass} font-semibold`}
                      placeholder="Block heading"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveBlock(idx, -1)}
                      className={secondaryBtnClass}
                      aria-label="Move block up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === blocks.length - 1}
                      onClick={() => moveBlock(idx, 1)}
                      className={secondaryBtnClass}
                      aria-label="Move block down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setBlocks((prev) => prev.filter((_, i) => i !== idx))}
                      className={dangerBtnClass}
                      aria-label="Delete block"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <FieldLabel label="Paragraphs (separate with blank line)">
                  <textarea
                    rows={3}
                    value={(blk.content?.paragraphs || []).join("\n\n")}
                    onChange={(e) =>
                      updateBlock(idx, {
                        content: {
                          ...blk.content,
                          paragraphs: e.target.value.split(/\n{2,}/),
                        },
                      })
                    }
                    className={inputClass}
                  />
                </FieldLabel>

                <StringListEditor
                  label="Bullet Points"
                  items={blk.content?.bullets || []}
                  onChange={(bullets) =>
                    updateBlock(idx, { content: { ...blk.content, bullets } })
                  }
                  placeholder="Add bullet point..."
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
                  <FieldLabel label="Optional Block Image URL">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={blk.content?.imageUrl || ""}
                        onChange={(e) =>
                          updateBlock(idx, {
                            content: { ...blk.content, imageUrl: e.target.value || null },
                          })
                        }
                        placeholder="/images/..."
                        className={inputClass}
                      />
                      <button
                        type="button"
                        onClick={() => setPickerBlockIdx(idx)}
                        className={secondaryBtnClass}
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </FieldLabel>

                  <ToggleSwitch
                    checked={blk.visible}
                    onChange={(visible) => updateBlock(idx, { visible })}
                    label="Visible on Portfolio"
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </AdminCard>

      <MediaPickerModal
        open={pickerBlockIdx !== null}
        onClose={() => setPickerBlockIdx(null)}
        onSelect={(url) => {
          if (pickerBlockIdx !== null) {
            const target = blocks[pickerBlockIdx];
            if (target) {
              updateBlock(pickerBlockIdx, {
                content: { ...target.content, imageUrl: url },
              });
            }
          }
        }}
      />
    </div>
  );
}
