import React, { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { adminApi } from "../../services/cmsClient";
import type { PersonalProfile, SocialLink } from "../../types/cms";
import {
  AdminCard,
  ConfirmModal,
  FieldLabel,
  StatusBadge,
  ToggleSwitch,
  dangerBtnClass,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "../components/AdminPrimitives";

export default function ContactSocialSection({
  profile,
  socialLinks,
  onSaved,
  onToast,
}: {
  profile: PersonalProfile;
  socialLinks: SocialLink[];
  onSaved: () => Promise<void>;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const [contactForm, setContactForm] = useState({
    email: profile.email,
    phone: profile.phone,
    website: profile.website,
    preferredContactMethod: profile.preferredContactMethod,
    currentProfessionalStatus: profile.currentProfessionalStatus,
    showEmailPublic: profile.showEmailPublic,
    showPhonePublic: profile.showPhonePublic,
  });
  const [editingSocial, setEditingSocial] = useState<Partial<SocialLink> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SocialLink | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setContactForm({
      email: profile.email,
      phone: profile.phone,
      website: profile.website,
      preferredContactMethod: profile.preferredContactMethod,
      currentProfessionalStatus: profile.currentProfessionalStatus,
      showEmailPublic: profile.showEmailPublic,
      showPhonePublic: profile.showPhonePublic,
    });
  }, [profile]);

  const saveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.saveProfile({ ...profile, ...contactForm });
      await onSaved();
      onToast("success", "Primary contact settings saved.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to save contact info.");
    } finally {
      setSaving(false);
    }
  };

  const saveSocial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSocial?.platform?.trim() || !editingSocial?.url?.trim()) return;
    setSaving(true);
    try {
      await adminApi.saveSocialLink(editingSocial);
      setEditingSocial(null);
      await onSaved();
      onToast("success", "Social profile saved.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to save social link.");
    } finally {
      setSaving(false);
    }
  };

  const moveSocial = async (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= socialLinks.length) return;
    const ids = socialLinks.map((s) => s.id);
    const [m] = ids.splice(idx, 1);
    ids.splice(nextIdx, 0, m);
    await adminApi.reorderSocialLinks(ids);
    await onSaved();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminApi.deleteSocialLink(deleteTarget.id);
      setDeleteTarget(null);
      await onSaved();
      onToast("success", `Removed "${deleteTarget.platform}".`);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={saveContact}>
        <AdminCard
          title="Central Contact Information"
          subtitle="Used by Contacts app, Resume sheet, Safari Contact page, and Spotlight"
          actions={
            <button type="submit" disabled={saving} className={primaryBtnClass}>
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save Contact Details</span>
            </button>
          }
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldLabel label="Email Address">
              <input
                type="email"
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Phone Number">
              <input
                type="text"
                value={contactForm.phone}
                onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Portfolio Website URL">
              <input
                type="url"
                value={contactForm.website}
                onChange={(e) => setContactForm({ ...contactForm, website: e.target.value })}
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Contact CTA / Availability Text">
              <input
                type="text"
                value={contactForm.currentProfessionalStatus}
                onChange={(e) =>
                  setContactForm({ ...contactForm, currentProfessionalStatus: e.target.value })
                }
                className={inputClass}
              />
            </FieldLabel>
          </div>
          <div className="mt-4 divide-y divide-[var(--os-separator)]">
            <ToggleSwitch
              checked={contactForm.showEmailPublic}
              onChange={(showEmailPublic) => setContactForm({ ...contactForm, showEmailPublic })}
              label="Show Email Publicly"
            />
            <ToggleSwitch
              checked={contactForm.showPhonePublic}
              onChange={(showPhonePublic) => setContactForm({ ...contactForm, showPhonePublic })}
              label="Show Phone Number Publicly"
            />
          </div>
        </AdminCard>
      </form>

      <AdminCard
        title="Social Media & Custom Platforms"
        subtitle="Manage LinkedIn, GitHub, Instagram, X, and custom external links"
        actions={
          <button
            type="button"
            onClick={() =>
              setEditingSocial({
                platform: "",
                label: "",
                url: "",
                icon: "/icons/atom.svg",
                bg: "#24292f",
                visible: true,
              })
            }
            className={primaryBtnClass}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Social Profile</span>
          </button>
        }
      >
        <div className="divide-y divide-[var(--os-separator)] border border-[var(--os-separator)] rounded-[12px] overflow-hidden">
          {socialLinks.map((s, idx) => (
            <div
              key={s.id}
              className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--surface-primary)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  style={{ backgroundColor: s.bg }}
                  className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0"
                >
                  <img src={s.icon} alt="" className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[13.5px] font-semibold">{s.label}</span>
                    <StatusBadge tone={s.visible ? "success" : "neutral"}>
                      {s.visible ? "Visible" : "Hidden"}
                    </StatusBadge>
                  </div>
                  <div className="text-[11.5px] text-[var(--text-secondary)] truncate">{s.url}</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button type="button" disabled={idx === 0} onClick={() => moveSocial(idx, -1)} className={secondaryBtnClass}>
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button type="button" disabled={idx === socialLinks.length - 1} onClick={() => moveSocial(idx, 1)} className={secondaryBtnClass}>
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => setEditingSocial(s)} className={secondaryBtnClass}>
                  Edit
                </button>
                <button type="button" onClick={() => setDeleteTarget(s)} className={dangerBtnClass}>
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </AdminCard>

      {editingSocial && (
        <form onSubmit={saveSocial}>
          <AdminCard
            title={editingSocial.id ? `Edit ${editingSocial.platform}` : "New Social Profile"}
            actions={
              <button type="button" onClick={() => setEditingSocial(null)} className={secondaryBtnClass}>
                Cancel
              </button>
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldLabel label="Platform Name" required>
                <input
                  type="text"
                  required
                  value={editingSocial.platform || ""}
                  onChange={(e) => setEditingSocial({ ...editingSocial, platform: e.target.value })}
                  placeholder="GitHub / Instagram / X"
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Display Label">
                <input
                  type="text"
                  value={editingSocial.label || ""}
                  onChange={(e) => setEditingSocial({ ...editingSocial, label: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Profile URL" required>
                <input
                  type="url"
                  required
                  value={editingSocial.url || ""}
                  onChange={(e) => setEditingSocial({ ...editingSocial, url: e.target.value })}
                  placeholder="https://..."
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Icon Path / URL">
                <input
                  type="text"
                  value={editingSocial.icon || ""}
                  onChange={(e) => setEditingSocial({ ...editingSocial, icon: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Badge Accent Color">
                <input
                  type="color"
                  value={editingSocial.bg || "#24292f"}
                  onChange={(e) => setEditingSocial({ ...editingSocial, bg: e.target.value })}
                  className="h-10 w-20 rounded border border-[var(--os-separator)] bg-transparent cursor-pointer"
                />
              </FieldLabel>
              <ToggleSwitch
                checked={editingSocial.visible !== false}
                onChange={(visible) => setEditingSocial({ ...editingSocial, visible })}
                label="Visible on Public Portfolio"
              />
            </div>
            <div className="mt-4 flex justify-end">
              <button type="submit" disabled={saving} className={primaryBtnClass}>
                <Save className="w-3.5 h-3.5" /> Save Social Profile
              </button>
            </div>
          </AdminCard>
        </form>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Social Profile"
        description={`Remove "${deleteTarget?.label}" from your social links?`}
        confirmLabel="Delete"
        danger
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
