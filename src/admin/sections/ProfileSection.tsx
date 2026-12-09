import React, { useEffect, useState } from "react";
import { Eye, Image as ImageIcon, Loader2, Save } from "lucide-react";
import { adminApi } from "../../services/cmsClient";
import type { PersonalProfile } from "../../types/cms";
import {
  AdminCard,
  FieldLabel,
  StringListEditor,
  ToggleSwitch,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "../components/AdminPrimitives";
import MediaPickerModal from "../components/MediaPickerModal";

export default function ProfileSection({
  initialProfile,
  onSaved,
  onPreview,
  onToast,
}: {
  initialProfile: PersonalProfile;
  onSaved: () => Promise<void>;
  onPreview: () => void;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const [form, setForm] = useState<PersonalProfile>(initialProfile);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<"profileImage" | "profileAvatar" | null>(null);

  useEffect(() => {
    setForm(initialProfile);
    setDirty(false);
  }, [initialProfile]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const patch = (updates: Partial<PersonalProfile>) => {
    setForm((prev) => ({ ...prev, ...updates }));
    setDirty(true);
  };

  const patchHero = (updates: Partial<PersonalProfile["hero"]>) => {
    setForm((prev) => ({ ...prev, hero: { ...prev.hero, ...updates } }));
    setDirty(true);
  };

  const patchSys = (updates: Partial<PersonalProfile["systemIdentity"]>) => {
    setForm((prev) => ({ ...prev, systemIdentity: { ...prev.systemIdentity, ...updates } }));
    setDirty(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      onToast("error", "Full name is required.");
      return;
    }
    setSaving(true);
    try {
      await adminApi.saveProfile(form);
      setDirty(false);
      await onSaved();
      onToast("success", "Personal profile saved to draft. Click Publish to push live.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10 py-2 bg-[var(--surface-secondary)]/90 backdrop-blur-md border-b border-[var(--os-separator)] -mx-2 px-2">
        <div className="flex items-center gap-2">
          <h2 className="text-[16px] font-bold">Personal Profile & Hero</h2>
          {dirty && (
            <span className="text-[11.5px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300">
              Unsaved Changes
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onPreview} className={secondaryBtnClass}>
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
          <button type="submit" disabled={saving} className={primaryBtnClass}>
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save Draft</span>
          </button>
        </div>
      </div>

      <AdminCard title="Basic Information" subtitle="Single source of truth across Desktop, About Me, Resume, Safari & Contacts">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FieldLabel label="Full Name" required>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => patch({ fullName: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="First Name">
              <input
                type="text"
                value={form.firstName}
                onChange={(e) => patch({ firstName: e.target.value })}
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Last Name">
              <input
                type="text"
                value={form.lastName}
                onChange={(e) => patch({ lastName: e.target.value })}
                className={inputClass}
              />
            </FieldLabel>
          </div>
          <FieldLabel label="Professional Title">
            <input
              type="text"
              value={form.professionalTitle}
              onChange={(e) => patch({ professionalTitle: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Short Headline">
            <input
              type="text"
              value={form.shortHeadline}
              onChange={(e) => patch({ shortHeadline: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Professional Tagline">
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => patch({ tagline: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Current Status / Availability Label">
            <input
              type="text"
              value={form.currentProfessionalStatus}
              onChange={(e) => patch({ currentProfessionalStatus: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Location (City, Region)">
            <input
              type="text"
              value={form.location}
              onChange={(e) => patch({ location: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Country">
              <input
                type="text"
                value={form.country}
                onChange={(e) => patch({ country: e.target.value })}
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Availability">
              <select
                value={form.availabilityStatus}
                onChange={(e) =>
                  patch({ availabilityStatus: e.target.value as PersonalProfile["availabilityStatus"] })
                }
                className={inputClass}
              >
                <option value="available">Available</option>
                <option value="open">Open to Offers</option>
                <option value="busy">Busy</option>
                <option value="unavailable">Unavailable</option>
              </select>
            </FieldLabel>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <FieldLabel label="Profile Image URL">
            <div className="flex gap-2">
              <input
                type="text"
                value={form.profileImage}
                onChange={(e) => patch({ profileImage: e.target.value })}
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setPickerTarget("profileImage")}
                className={secondaryBtnClass}
              >
                <ImageIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          </FieldLabel>
          <FieldLabel label="Profile Avatar URL">
            <div className="flex gap-2">
              <input
                type="text"
                value={form.profileAvatar}
                onChange={(e) => patch({ profileAvatar: e.target.value })}
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setPickerTarget("profileAvatar")}
                className={secondaryBtnClass}
              >
                <ImageIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          </FieldLabel>
        </div>

        <div className="space-y-4 mt-4">
          <FieldLabel label="Short Introduction">
            <textarea
              rows={2}
              value={form.shortIntroduction}
              onChange={(e) => patch({ shortIntroduction: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Profile Description">
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => patch({ description: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Full Biography">
            <textarea
              rows={5}
              value={form.fullBiography}
              onChange={(e) => patch({ fullBiography: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
        </div>
      </AdminCard>

      <AdminCard title="Desktop Hero Typography" subtitle="Controls the centered editorial title and subtitle on the macOS desktop">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FieldLabel label="Main Name Text">
            <input
              type="text"
              value={form.hero.mainNameText}
              onChange={(e) => patchHero({ mainNameText: e.target.value })}
              placeholder="SOURAV DUBEY"
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Subtitle">
            <input
              type="text"
              value={form.hero.subtitle}
              onChange={(e) => patchHero({ subtitle: e.target.value })}
              placeholder="FULL STACK · MOBILE · BLOCKCHAIN"
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Welcome Message">
            <input
              type="text"
              value={form.hero.welcomeMessage}
              onChange={(e) => patchHero({ welcomeMessage: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Optional Animated Text">
            <input
              type="text"
              value={form.hero.animatedText}
              onChange={(e) => patchHero({ animatedText: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Text Alignment">
            <select
              value={form.hero.alignment}
              onChange={(e) => patchHero({ alignment: e.target.value as PersonalProfile["hero"]["alignment"] })}
              className={inputClass}
            >
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </FieldLabel>
          <FieldLabel label="Hero Animation Preference">
            <select
              value={form.hero.animationStyle}
              onChange={(e) =>
                patchHero({ animationStyle: e.target.value as PersonalProfile["hero"]["animationStyle"] })
              }
              className={inputClass}
            >
              <option value="cinematic">Cinematic GSAP Reveal</option>
              <option value="subtle">Subtle Fade</option>
              <option value="none">None (Static)</option>
            </select>
          </FieldLabel>
        </div>

        <div className="mt-4 space-y-4">
          <FieldLabel label="Supporting Description">
            <textarea
              rows={2}
              value={form.hero.supportingDescription}
              onChange={(e) => patchHero({ supportingDescription: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <StringListEditor
            label="Profession Role Badges"
            items={form.hero.professionLabels || []}
            onChange={(professionLabels) => patchHero({ professionLabels })}
            placeholder="e.g. Full Stack Developer"
          />
          <ToggleSwitch
            checked={form.hero.visible}
            onChange={(visible) => patchHero({ visible })}
            label="Show Desktop Hero Title"
            description="Toggle visibility of the centered hero typography on the desktop wallpaper"
          />
        </div>
      </AdminCard>

      <AdminCard title="Personal Contact & Privacy" subtitle="Private fields stay hidden from public endpoints unless explicitly marked visible">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FieldLabel label="Email">
            <input
              type="email"
              value={form.email}
              onChange={(e) => patch({ email: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Phone Number">
            <input
              type="text"
              value={form.phone}
              onChange={(e) => patch({ phone: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Website">
            <input
              type="url"
              value={form.website}
              onChange={(e) => patch({ website: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Preferred Contact Method">
            <input
              type="text"
              value={form.preferredContactMethod}
              onChange={(e) => patch({ preferredContactMethod: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
        </div>
        <div className="mt-4 divide-y divide-[var(--os-separator)]">
          <ToggleSwitch
            checked={form.showEmailPublic}
            onChange={(showEmailPublic) => patch({ showEmailPublic })}
            label="Expose Email Publicly"
            description="Show your email address in Contacts, Resume, and Safari Contact page"
          />
          <ToggleSwitch
            checked={form.showPhonePublic}
            onChange={(showPhonePublic) => patch({ showPhonePublic })}
            label="Expose Phone Number Publicly"
            description="Keep off unless you explicitly want visitors to see your phone number"
          />
        </div>
      </AdminCard>

      <AdminCard title="About This Mac Identity" subtitle="Metadata shown inside Apple Menu → About This Mac">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FieldLabel label="OS Name">
            <input
              type="text"
              value={form.systemIdentity?.osName || ""}
              onChange={(e) => patchSys({ osName: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Portfolio Version">
            <input
              type="text"
              value={form.systemIdentity?.portfolioVersion || ""}
              onChange={(e) => patchSys({ portfolioVersion: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
          <FieldLabel label="Serial Number">
            <input
              type="text"
              value={form.systemIdentity?.serialNumber || ""}
              onChange={(e) => patchSys({ serialNumber: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>
        </div>
      </AdminCard>

      <MediaPickerModal
        open={Boolean(pickerTarget)}
        category="general"
        onClose={() => setPickerTarget(null)}
        onSelect={(url) => {
          if (pickerTarget) patch({ [pickerTarget]: url });
        }}
      />
    </form>
  );
}
