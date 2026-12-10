import React, { useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Mail,
  Send,
} from "lucide-react";
import { submitPublicContact } from "../../services/cmsClient";
import type {
  PersonalProfile,
  RecruiterModeConfig,
  RecruiterSectionConfig,
  SocialLink,
} from "../../types/cms";
import { buildMailtoUrl, getAvailabilityMeta } from "./recruiterHelpers";

const OPPORTUNITY_TYPES = [
  "Full-time position",
  "Contract",
  "Freelance",
  "Collaboration",
  "Other",
];

export default function RecruiterContact({
  section,
  profile,
  config,
  socialLinks,
  onContactAction,
  onSocialClick,
}: {
  section: RecruiterSectionConfig;
  profile: PersonalProfile;
  config: RecruiterModeConfig;
  socialLinks: SocialLink[];
  onContactAction: (action: string) => void;
  onSocialClick: (platform: string) => void;
}) {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [form, setForm] = useState({
    name: "",
    company: "",
    email: "",
    opportunityType: "Full-time position",
    message: "",
    websiteUrl: "", // Honeypot spam trap
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const publicEmail = profile.showEmailPublic === false ? "" : profile.email;
  const availability = getAvailabilityMeta(
    config.availabilityStatus,
    config.availabilityLabel || profile.currentProfessionalStatus
  );
  const visibleSocials = (socialLinks || []).filter((s) => s.visible !== false);
  const mailtoUrl = buildMailtoUrl(publicEmail, profile.fullName);

  const handleCopyEmail = () => {
    if (!publicEmail) return;
    navigator.clipboard?.writeText(publicEmail).catch(() => {});
    setCopiedEmail(true);
    onContactAction("email_copied");
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();
    const trimmedMessage = form.message.trim();

    if (trimmedName.length < 2) {
      setErrorMsg("Please enter your name (at least 2 characters).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (trimmedMessage.length < 10) {
      setErrorMsg("Please include a brief message (at least 10 characters).");
      return;
    }

    setSubmitting(true);
    try {
      await submitPublicContact({
        name: trimmedName,
        company: form.company.trim(),
        email: trimmedEmail,
        opportunityType: form.opportunityType,
        message: trimmedMessage,
        websiteUrl: form.websiteUrl,
        source: "recruiter-mode",
      });
      setSubmitted(true);
      onContactAction("contact_submitted");
      setForm({
        name: "",
        company: "",
        email: "",
        opportunityType: "Full-time position",
        message: "",
        websiteUrl: "",
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to send your message right now. Please try emailing directly."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      data-recruiter-section="contact"
      className="py-8 sm:py-12 scroll-mt-16"
    >
      <div className="mb-6">
        <h2 className="text-[24px] sm:text-[30px] font-bold tracking-tight">
          {config.contactSectionHeading || section.heading || "Let's Build Something Together."}
        </h2>
        <p className="text-[14.5px] text-[var(--rec-text-muted)] mt-1.5 max-w-2xl">
          {config.contactSectionSubheading || section.description}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Direct Contact Details Card */}
        <div
          className={`${
            config.showContactForm !== false ? "lg:col-span-5" : "lg:col-span-12"
          } recruiter-card rounded-2xl p-6 flex flex-col justify-between gap-5`}
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[12px] font-semibold border ${availability.badgeClass}`}
              >
                <span className={`w-2 h-2 rounded-full ${availability.dotClass}`} />
                <span>{availability.label}</span>
              </span>
              {(config.preferredContactMethod || profile.preferredContactMethod) && (
                <span className="text-[12px] text-[var(--rec-text-subtle)]">
                  Preferred: {config.preferredContactMethod || profile.preferredContactMethod}
                </span>
              )}
            </div>

            {publicEmail && (
              <div className="p-4 rounded-xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--rec-border)] space-y-2.5">
                <div className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--rec-text-subtle)]">
                  Direct Email
                </div>
                <div className="text-[15px] font-semibold break-all text-[var(--rec-text)]">
                  {publicEmail}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={mailtoUrl}
                    onClick={() => onContactAction("contact_clicked")}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[var(--rec-accent)] text-white text-[13px] font-semibold hover:brightness-110 transition-all"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Send Me an Email</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[var(--rec-border-strong)] bg-[var(--rec-card-solid)] text-[12.5px] font-medium hover:bg-black/[0.04] dark:hover:bg-white/[0.06] cursor-pointer"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="text-emerald-600 dark:text-emerald-300">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Email Address</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {profile.website && (
              <a
                href={profile.website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3.5 rounded-xl border border-[var(--rec-border)] hover:border-[var(--rec-border-strong)] transition-colors"
              >
                <span className="inline-flex items-center gap-2.5 text-[13.5px] font-medium">
                  <Globe className="w-4 h-4 text-[var(--rec-accent)]" />
                  <span>{profile.website.replace(/^https?:\/\//, "")}</span>
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-[var(--rec-text-subtle)]" />
              </a>
            )}
          </div>

          {visibleSocials.length > 0 && (
            <div className="pt-3 border-t border-[var(--rec-border)] space-y-2.5">
              <div className="text-[12px] font-semibold text-[var(--rec-text-subtle)]">
                Professional Profiles
              </div>
              <div className="flex flex-wrap gap-2">
                {visibleSocials.map((s) => {
                  const name = s.label || s.text || s.platform;
                  const href = s.url || s.link;
                  return (
                    <a
                      key={s.id}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onSocialClick(name.toLowerCase())}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--rec-border)] bg-[var(--rec-card-solid)] text-[13px] font-medium hover:border-[var(--rec-border-strong)] transition-colors"
                    >
                      {s.icon && (
                        <img
                          src={s.icon}
                          alt=""
                          className="w-4 h-4 object-contain dark:invert-[0.1]"
                        />
                      )}
                      <span>{name}</span>
                      <ExternalLink className="w-3 h-3 opacity-60" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Integrated Contact Form */}
        {config.showContactForm !== false && (
          <div className="lg:col-span-7 recruiter-card rounded-2xl p-6 recruiter-no-print">
            {submitted ? (
              <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center space-y-3 py-6">
                <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-[18px] font-bold text-[var(--rec-text)]">
                  Message Received
                </h3>
                <p className="text-[14px] text-[var(--rec-text-muted)] max-w-md">
                  Thank you for reaching out. Your inquiry has been saved and I will respond promptly.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-2 h-9 px-4 rounded-xl border border-[var(--rec-border-strong)] text-[13px] font-medium hover:bg-black/[0.04] dark:hover:bg-white/[0.06] cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-[12.5px] font-semibold text-[var(--rec-text)]">
                      Name <span className="text-rose-500">*</span>
                    </span>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Your name"
                      className="w-full h-10 px-3.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.05] border border-[var(--rec-border)] text-[13.5px] text-[var(--rec-text)] outline-none focus:border-[var(--rec-accent)]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-[12.5px] font-semibold text-[var(--rec-text)]">
                      Company / Team
                    </span>
                    <input
                      type="text"
                      value={form.company}
                      onChange={(e) => setForm({ ...form, company: e.target.value })}
                      placeholder="Organization name"
                      className="w-full h-10 px-3.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.05] border border-[var(--rec-border)] text-[13.5px] text-[var(--rec-text)] outline-none focus:border-[var(--rec-accent)]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-[12.5px] font-semibold text-[var(--rec-text)]">
                      Email <span className="text-rose-500">*</span>
                    </span>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@company.com"
                      className="w-full h-10 px-3.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.05] border border-[var(--rec-border)] text-[13.5px] text-[var(--rec-text)] outline-none focus:border-[var(--rec-accent)]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-[12.5px] font-semibold text-[var(--rec-text)]">
                      Opportunity Type
                    </span>
                    <select
                      value={form.opportunityType}
                      onChange={(e) =>
                        setForm({ ...form, opportunityType: e.target.value })
                      }
                      className="w-full h-10 px-3.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.05] border border-[var(--rec-border)] text-[13.5px] text-[var(--rec-text)] outline-none focus:border-[var(--rec-accent)]"
                    >
                      {OPPORTUNITY_TYPES.map((opt) => (
                        <option key={opt} value={opt} className="bg-[var(--rec-card-solid)]">
                          {opt}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Honeypot anti-spam field */}
                <div aria-hidden="true" className="hidden">
                  <label>
                    Website
                    <input
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={form.websiteUrl}
                      onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
                    />
                  </label>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-[12.5px] font-semibold text-[var(--rec-text)]">
                    Message <span className="text-rose-500">*</span>
                  </span>
                  <textarea
                    rows={4}
                    required
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Share role details, project scope, or timeline..."
                    className="w-full p-3.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.05] border border-[var(--rec-border)] text-[13.5px] text-[var(--rec-text)] outline-none focus:border-[var(--rec-accent)] resize-y"
                  />
                </label>

                {errorMsg && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/12 border border-rose-500/25 text-rose-700 dark:text-rose-300 text-[13px]"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-[12px] text-[var(--rec-text-subtle)]">
                    Validated & rate-limited · No credentials exposed
                  </span>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-[var(--rec-accent)] text-white text-[13.5px] font-semibold shadow-xs hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>{submitting ? "Sending..." : "Send Inquiry"}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
