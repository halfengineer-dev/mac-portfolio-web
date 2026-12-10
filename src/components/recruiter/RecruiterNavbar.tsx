import { useState } from "react";
import {
  ArrowLeft,
  Download,
  Mail,
  Menu,
  Moon,
  Sun,
  X,
} from "lucide-react";
import type { PersonalProfile, RecruiterSectionConfig, ResumeVersion } from "../../types/cms";

const NAV_SECTION_IDS = new Set([
  "summary",
  "experience",
  "projects",
  "skills",
  "education",
  "contact",
]);

export default function RecruiterNavbar({
  profile,
  sections,
  activeSection,
  scrollProgress,
  theme,
  activeResume,
  onToggleTheme,
  onNavigateSection,
  onDownloadResume,
  onExit,
}: {
  profile: PersonalProfile;
  sections: RecruiterSectionConfig[];
  activeSection: string;
  scrollProgress: number;
  theme: "light" | "dark";
  activeResume: ResumeVersion | null;
  onToggleTheme: () => void;
  onNavigateSection: (id: string) => void;
  onDownloadResume: () => void;
  onExit: () => void;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = sections.filter((s) => NAV_SECTION_IDS.has(s.id));

  const handleNavClick = (id: string) => {
    setMobileMenuOpen(false);
    onNavigateSection(id);
  };

  return (
    <header className="recruiter-no-print sticky top-0 z-40 recruiter-glass-bar">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3">
        {/* Left: Identity & macOS Return */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => handleNavClick("hero")}
            className="flex items-center gap-2.5 text-left rounded-xl py-1 pr-2 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-[var(--rec-accent)] min-w-0 cursor-pointer"
          >
            <img
              src={profile.profileAvatar || profile.profileImage || "/images/profile.png"}
              alt={profile.fullName}
              className="w-8 h-8 rounded-full object-cover object-[50%_18%] ring-1 ring-black/10 dark:ring-white/20 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[13.5px] font-semibold tracking-tight truncate">
                {profile.fullName}
              </div>
              <div className="text-[11px] text-[var(--rec-text-subtle)] hidden sm:block truncate">
                Recruiter Workspace
              </div>
            </div>
          </button>
        </div>

        {/* Center: Section Links */}
        <nav
          aria-label="Recruiter profile sections"
          className="hidden lg:flex items-center gap-1"
        >
          {navLinks.map((sec) => {
            const isActive = activeSection === sec.id;
            return (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(sec.id);
                }}
                className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--rec-accent)] ${
                  isActive
                    ? "bg-[var(--rec-accent-soft)] text-[var(--rec-accent)] font-semibold"
                    : "text-[var(--rec-text-muted)] hover:text-[var(--rec-text)] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                }`}
              >
                {sec.label}
              </a>
            );
          })}
        </nav>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {activeResume && (
            <button
              type="button"
              onClick={onDownloadResume}
              className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[var(--rec-accent)] text-white text-[12.5px] font-semibold shadow-xs hover:brightness-110 transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Resume</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleNavClick("contact")}
            className="hidden md:inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[var(--rec-border-strong)] bg-[var(--rec-card)] text-[12.5px] font-medium hover:bg-black/[0.04] dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Contact Me</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Switch to light appearance" : "Switch to dark appearance"}
            title={theme === "dark" ? "Light appearance" : "Dark appearance"}
            className="w-8 h-8 rounded-lg border border-[var(--rec-border)] bg-[var(--rec-card)] flex items-center justify-center text-[var(--rec-text-muted)] hover:text-[var(--rec-text)] hover:border-[var(--rec-border-strong)] transition-colors cursor-pointer"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onExit}
            title="Return to macOS Tahoe Desktop (⌥⇧R)"
            className="inline-flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-lg border border-[var(--rec-border)] bg-[var(--rec-card)] text-[12px] font-medium text-[var(--rec-text-muted)] hover:text-[var(--rec-text)] hover:border-[var(--rec-border-strong)] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Desktop OS</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden w-8 h-8 rounded-lg border border-[var(--rec-border)] bg-[var(--rec-card)] flex items-center justify-center text-[var(--rec-text)] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Subtle Scroll Progress Indicator */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-transparent overflow-hidden"
      >
        <div
          className="h-full bg-[var(--rec-accent)] transition-[width] duration-150 ease-out"
          style={{ width: `${Math.min(100, Math.max(0, scrollProgress))}%` }}
        />
      </div>

      {/* Mobile Compact Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[var(--rec-border)] bg-[var(--rec-card-solid)] px-4 py-3 space-y-2 shadow-lg">
          <div className="grid grid-cols-2 gap-1.5">
            {navLinks.map((sec) => {
              const isActive = activeSection === sec.id;
              return (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(sec.id);
                  }}
                  className={`px-3 py-2 rounded-lg text-[13px] font-medium ${
                    isActive
                      ? "bg-[var(--rec-accent-soft)] text-[var(--rec-accent)] font-semibold"
                      : "text-[var(--rec-text-muted)] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                  }`}
                >
                  {sec.label}
                </a>
              );
            })}
          </div>
          <div className="flex items-center gap-2 pt-2 border-t border-[var(--rec-border)]">
            {activeResume && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onDownloadResume();
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg bg-[var(--rec-accent)] text-white text-[13px] font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Resume</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleNavClick("contact")}
              className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg border border-[var(--rec-border-strong)] text-[13px] font-medium"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Contact Me</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
