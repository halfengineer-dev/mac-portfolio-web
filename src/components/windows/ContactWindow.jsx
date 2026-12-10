import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Briefcase,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  Mail,
  MapPin,
  MoreHorizontal,
  PanelLeft,
  Phone,
  Plus,
  Search,
  Send,
  Share,
  Trophy,
  User,
  UserPlus,
  X,
} from "lucide-react";
import { useDesktopStore } from "../../store/desktopStore";
import WindowFrame from "./WindowFrame";
import { useWindowFrameControls } from "./windowControlsContext";
import { DEFAULT_CONTACTS, RESUME_MORE_LINKS, buildCmsContacts } from "./contactData";
import { useCmsStore } from "../../store/cmsStore";

function buildVCardString(contact) {
  const fullName = contact.displayName || contact.name || "Contact";
  const parts = fullName.trim().split(/\s+/);
  const firstName = parts[0] || "";
  const lastName = parts.slice(1).join(" ");
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${lastName};${firstName};;;`,
    `FN:${fullName}`,
    contact.role ? `TITLE:${contact.role}` : null,
    contact.email ? `EMAIL;TYPE=INTERNET:${contact.email}` : null,
    contact.phone ? `TEL;TYPE=CELL:${contact.phone}` : null,
    contact.websiteUrl ? `URL:${contact.websiteUrl}` : null,
    contact.location ? `ADR;TYPE=HOME:;;${contact.location};;;;` : null,
    contact.notes ? `NOTE:${String(contact.notes).replace(/\n+/g, " ")}` : null,
    "END:VCARD",
  ].filter(Boolean);
  return lines.join("\r\n");
}

function ContactAvatar({ contact, size = "sm", variant = "circle" }) {
  const isHero = size === "hero";
  const dim = isHero
    ? "w-[88px] h-[88px] sm:w-[104px] sm:h-[104px] text-[30px]"
    : size === "md"
    ? "w-9 h-9 text-[12px]"
    : "w-7 h-7 text-[11px]";

  const radiusClass = variant === "squircle" ? "rounded-[9px]" : "rounded-full";

  if (contact.avatarType === "img" && contact.avatarSrc) {
    return (
      <div className={`relative shrink-0 ${isHero ? "p-[2.5px]" : ""}`}>
        {isHero && (
          <div
            aria-hidden="true"
            className="absolute -inset-2 rounded-full opacity-80 blur-md pointer-events-none"
            style={{
              background:
                "conic-gradient(from 180deg at 50% 50%, rgba(125,211,252,0.85), rgba(167,139,250,0.75), rgba(56,189,248,0.85), rgba(125,211,252,0.85))",
            }}
          />
        )}
        <img
          src={contact.avatarSrc}
          alt={contact.displayName || contact.name || ""}
          className={`relative ${dim} ${radiusClass} object-cover object-[50%_18%] shrink-0 ${
            isHero
              ? "ring-2 ring-[#bae6fd]/85 shadow-[0_0_24px_rgba(56,189,248,0.45)]"
              : "ring-1 ring-white/25 shadow-xs"
          }`}
        />
      </div>
    );
  }

  if (contact.avatarType === "icon" && contact.iconSrc) {
    const iconDim = isHero ? "w-12 h-12" : "w-4 h-4";
    return (
      <div
        style={{ background: contact.avatarBg || "linear-gradient(145deg, #2563eb, #1d4ed8)" }}
        className={`${dim} ${radiusClass} flex items-center justify-center shrink-0 shadow-md ring-1 ring-white/20`}
      >
        <img src={contact.iconSrc} alt="" className={`${iconDim} object-contain`} />
      </div>
    );
  }

  return (
    <div
      style={{ background: contact.avatarBg || "linear-gradient(145deg, #2563eb, #1e40af)" }}
      className={`${dim} ${radiusClass} flex items-center justify-center shrink-0 font-semibold text-white tracking-tight shadow-sm ring-1 ring-white/20`}
    >
      {contact.initials || (contact.name || "C").slice(0, 2).toUpperCase()}
    </div>
  );
}

function PosterBackdrop({ glowColor = "rgba(96, 165, 250, 0.28)" }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Twilight sky base */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(155deg, #0b162d 0%, #15284c 42%, #1d2846 68%, #101729 100%)",
        }}
      />
      {/* Warm golden-peach sunset horizon glow on right (matching mockup) */}
      <div
        className="absolute -right-16 top-16 w-[380px] h-[280px] rounded-full blur-3xl opacity-60"
        style={{
          background:
            "radial-gradient(circle, rgba(234,153,104,0.48) 0%, rgba(168,85,120,0.22) 48%, transparent 72%)",
        }}
      />
      {/* Cool cyan/blue atmospheric aura behind hero */}
      <div
        className="absolute left-8 top-4 w-[280px] h-[240px] rounded-full blur-3xl opacity-75"
        style={{
          background: `radial-gradient(circle, ${glowColor} 0%, transparent 70%)`,
        }}
      />
      {/* Layered mountain silhouette SVG */}
      <svg
        viewBox="0 0 800 420"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 w-full h-[68%] opacity-75"
      >
        <defs>
          <linearGradient id="mtnFar" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1b2f57" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#2a2a47" stopOpacity="0.45" />
          </linearGradient>
          <linearGradient id="mtnMid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#142342" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#0c1528" stopOpacity="0.96" />
          </linearGradient>
          <linearGradient id="mtnNear" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0d172c" stopOpacity="0.94" />
            <stop offset="100%" stopColor="#09101f" stopOpacity="1" />
          </linearGradient>
        </defs>
        <path
          d="M0 215 Q120 155 245 190 T500 150 T800 130 L800 420 L0 420 Z"
          fill="url(#mtnFar)"
        />
        <path
          d="M0 250 Q160 205 310 240 T610 195 T800 225 L800 420 L0 420 Z"
          fill="url(#mtnMid)"
        />
        <path
          d="M0 305 Q200 265 410 305 T800 280 L800 420 L0 420 Z"
          fill="url(#mtnNear)"
        />
      </svg>
      {/* Subtle top-to-bottom readability scrim */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/35" />
    </div>
  );
}

function ContactSidebar({
  contacts,
  selectedId,
  selectedContact,
  onSelect,
  onNewContact,
  onShareCard,
  onExportVCard,
  searchQuery,
  isMax,
  isMobile,
}) {
  const grouped = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? contacts.filter((c) =>
          [c.name, c.displayName, c.subtitle, c.role, c.email, c.location]
            .filter(Boolean)
            .some((field) => field.toLowerCase().includes(q))
        )
      : contacts;

    const myCards = filtered.filter((c) => c.isMyCard);
    const others = filtered.filter((c) => !c.isMyCard);
    return { myCards, others };
  }, [contacts, searchQuery]);

  const widthClass = isMobile
    ? "w-full flex-1"
    : isMax
    ? "w-[270px] lg:w-[295px] shrink-0"
    : "w-[215px] sm:w-[235px] shrink-0";

  return (
    <aside
      aria-label="Contacts list"
      className={`${widthClass} relative flex flex-col min-h-0 border-r border-black/10 dark:border-white/[0.08] bg-[#e9ecf3]/95 dark:bg-[#131a29]/95 overflow-hidden`}
    >
      {/* Subtle blue macOS wave glow in bottom-left corner matching mockup */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-14 -bottom-14 w-56 h-48 rounded-full opacity-45 dark:opacity-70 blur-2xl"
        style={{
          background:
            "radial-gradient(circle at 35% 65%, rgba(37, 99, 235, 0.55), rgba(56, 189, 248, 0.2) 55%, transparent 75%)",
        }}
      />

      <div className="relative z-10 flex-1 overflow-y-auto os-scroll px-2.5 py-2.5 flex flex-col justify-between gap-3">
        <div className="space-y-3">
          {/* My Card Pill */}
          {grouped.myCards.length > 0 && (
            <div className="space-y-1">
              {grouped.myCards.map((c) => {
                const active = c.id === selectedId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelect(c.id)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[12px] text-left transition-all ${
                      active
                        ? "bg-gradient-to-r from-[#2b6ef2] to-[#1d4ed8] text-white shadow-[0_6px_18px_rgba(37,99,235,0.35)] ring-1 ring-white/20"
                        : "hover:bg-black/[0.05] dark:hover:bg-white/[0.06]"
                    }`}
                  >
                    <ContactAvatar contact={c} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-semibold leading-tight truncate">
                        {c.name}
                      </div>
                      <div
                        className={`text-[11px] leading-tight mt-0.5 truncate ${
                          active ? "text-white/85" : "text-[var(--text-secondary)]"
                        }`}
                      >
                        {c.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Contacts List */}
          {grouped.others.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-medium text-[var(--text-tertiary)] tracking-wide">
                Contacts
              </div>
              <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                {grouped.others.map((c) => {
                  const active = c.id === selectedId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelect(c.id)}
                      className={`w-full flex items-center gap-2.5 px-2 py-2 text-left transition-colors ${
                        active
                          ? "bg-[#1d5be0] text-white rounded-[10px]"
                          : "hover:bg-black/[0.05] dark:hover:bg-white/[0.06] rounded-[8px]"
                      }`}
                    >
                      <ContactAvatar contact={c} size="sm" variant="squircle" />
                      <div className="min-w-0 flex-1">
                        <div className="text-[12.5px] font-medium leading-tight truncate">
                          {c.name}
                        </div>
                        {c.subtitle && (
                          <div
                            className={`text-[10.5px] leading-tight mt-0.5 truncate ${
                              active ? "text-white/80" : "text-[var(--text-tertiary)]"
                            }`}
                          >
                            {c.subtitle}
                          </div>
                        )}
                      </div>
                      <ChevronRight
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active ? "text-white/85" : "opacity-40"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {grouped.myCards.length === 0 && grouped.others.length === 0 && (
            <div className="py-10 px-3 text-center text-[12px] text-[var(--text-tertiary)]">
              No contacts matching &ldquo;{searchQuery}&rdquo;
            </div>
          )}
        </div>

        {/* Actions Section */}
        <div className="pt-1">
          <div className="px-2 pb-1.5 text-[11px] font-medium text-[var(--text-tertiary)] tracking-wide">
            Actions
          </div>
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={onNewContact}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-[12px] font-medium bg-black/[0.045] hover:bg-black/[0.08] dark:bg-white/[0.07] dark:hover:bg-white/[0.12] border border-black/[0.06] dark:border-white/[0.08] transition-colors text-left"
            >
              <UserPlus className="w-3.5 h-3.5 opacity-80 shrink-0" />
              <span>New Contact</span>
            </button>
            <button
              type="button"
              onClick={() => onShareCard(selectedContact)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-[12px] font-medium bg-black/[0.045] hover:bg-black/[0.08] dark:bg-white/[0.07] dark:hover:bg-white/[0.12] border border-black/[0.06] dark:border-white/[0.08] transition-colors text-left"
            >
              <Share className="w-3.5 h-3.5 opacity-80 shrink-0" />
              <span>Share Card</span>
            </button>
            <button
              type="button"
              onClick={() => onExportVCard(selectedContact)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-[12px] font-medium bg-black/[0.045] hover:bg-black/[0.08] dark:bg-white/[0.07] dark:hover:bg-white/[0.12] border border-black/[0.06] dark:border-white/[0.08] transition-colors text-left"
            >
              <Download className="w-3.5 h-3.5 opacity-80 shrink-0" />
              <span>Export vCard</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

function AddContactModal({ onClose, onAdd }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("");
  const [notes, setNotes] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onAdd({
      name: trimmed,
      email: email.trim() || "contact@example.com",
      phone: phone.trim(),
      role: role.trim() || "Saved Contact",
      notes: notes.trim() || "Added from Contacts.",
    });
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-40 bg-black/45 backdrop-blur-[4px] flex items-center justify-center p-4"
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="tahoe-glass-elevated w-full max-w-[340px] rounded-[16px] p-4 space-y-3 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-[14px] font-bold">New Contact</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close new contact modal"
            className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-2 text-[12px]">
          <input
            type="text"
            required
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full Name"
            className="w-full px-3 py-1.5 rounded-[9px] bg-black/[0.05] dark:bg-white/[0.08] border border-[var(--os-separator)] outline-none focus:border-[#0a84ff]"
          />
          <input
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Role or Company"
            className="w-full px-3 py-1.5 rounded-[9px] bg-black/[0.05] dark:bg-white/[0.08] border border-[var(--os-separator)] outline-none focus:border-[#0a84ff]"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            className="w-full px-3 py-1.5 rounded-[9px] bg-black/[0.05] dark:bg-white/[0.08] border border-[var(--os-separator)] outline-none focus:border-[#0a84ff]"
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone number (optional)"
            className="w-full px-3 py-1.5 rounded-[9px] bg-black/[0.05] dark:bg-white/[0.08] border border-[var(--os-separator)] outline-none focus:border-[#0a84ff]"
          />
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes"
            className="w-full px-3 py-1.5 rounded-[9px] bg-black/[0.05] dark:bg-white/[0.08] border border-[var(--os-separator)] outline-none focus:border-[#0a84ff] resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-[8px] text-[12px] font-medium hover:bg-black/8 dark:hover:bg-white/10"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-3.5 py-1 rounded-[8px] bg-[#0a84ff] text-white text-[12px] font-semibold hover:brightness-110"
          >
            Add Contact
          </button>
        </div>
      </form>
    </div>
  );
}

function ContactBody() {
  const controls = useWindowFrameControls();
  const showToast = useDesktopStore((s) => s.showToast);
  const openWindow = useDesktopStore((s) => s.openWindow);

  const cmsData = useCmsStore((s) => s.data);
  const cmsContacts = useMemo(() => buildCmsContacts(cmsData), [cmsData]);

  const [customContacts, setCustomContacts] = useState([]);
  const [localOverrides, setLocalOverrides] = useState({});
  const [selectedId, setSelectedId] = useState(
    cmsContacts[0]?.id || DEFAULT_CONTACTS[0].id
  );

  const contacts = useMemo(
    () =>
      [...cmsContacts, ...customContacts].map((c) =>
        localOverrides[c.id] ? { ...c, ...localOverrides[c.id] } : c
      ),
    [cmsContacts, customContacts, localOverrides]
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [showSidebar, setShowSidebar] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");
  const [showAboutExpanded, setShowAboutExpanded] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );
  const [isCompactWidth, setIsCompactWidth] = useState(false);
  const containerRef = useRef(null);
  const [mobileShowList, setMobileShowList] = useState(false);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect?.width ?? 880;
      setIsCompactWidth(width < 580);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const narrowLayout = isMobile || isCompactWidth;

  const selectedContact =
    contacts.find((c) => c.id === selectedId) || contacts[0];

  const isMax = Boolean(controls?.isMaximized);

  const handleCopyField = (key, label, value) => {
    if (!value) return;
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? "" : prev));
    }, 1600);
    showToast(`${label} Copied`, value, { appId: "contact" });
  };

  const handleShareContact = (contact) => {
    const summary = [
      contact.displayName || contact.name,
      contact.role,
      contact.email ? `Email: ${contact.email}` : null,
      contact.phone ? `Phone: ${contact.phone}` : null,
      contact.websiteUrl ? `Web: ${contact.websiteUrl}` : null,
      contact.location ? `Location: ${contact.location}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    navigator.clipboard?.writeText(summary).catch(() => {});
    showToast("Card Shared", `${contact.displayName || contact.name} details copied`, {
      appId: "contact",
    });
  };

  const handleExportVCard = (contact) => {
    try {
      const vcf = buildVCardString(contact);
      const blob = new Blob([vcf], { type: "text/vcard;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const slug = (contact.displayName || contact.name || "contact")
        .trim()
        .replace(/\s+/g, "_");
      a.href = url;
      a.download = `${slug}.vcf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast("vCard Exported", `${slug}.vcf downloaded`, { appId: "contact" });
    } catch {
      handleShareContact(contact);
    }
  };

  const handleOpenMaps = (location) => {
    if (!location || typeof window === "undefined") return;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleUpdateField = (field, value) => {
    setLocalOverrides((prev) => ({
      ...prev,
      [selectedContact.id]: { ...(prev[selectedContact.id] || {}), [field]: value },
    }));
  };

  const handleAddContact = ({ name, email, phone, role, notes }) => {
    const id = `custom-${Date.now()}`;
    const initials = name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("");
    const newContact = {
      id,
      name,
      displayName: name,
      subtitle: role,
      section: name[0]?.toUpperCase() || "#",
      avatarType: "initials",
      initials: initials || "NC",
      avatarBg: "linear-gradient(145deg, #2563eb 0%, #1d4ed8 100%)",
      role,
      location: "Saved Contact",
      availability: "Saved",
      email,
      phone,
      emailLabel: "email",
      website: "",
      websiteUrl: "",
      sharedLabel: "Contacts Only",
      notes,
      posterGradient: "linear-gradient(155deg, #0d1b36 0%, #172d52 52%, #111b2e 100%)",
      posterGlow: "rgba(96, 165, 250, 0.24)",
      accentLabelColor: "#7dd3fc",
    };
    setCustomContacts((prev) => [...prev, newContact]);
    setSelectedId(id);
    setMobileShowList(false);
    setShowAboutExpanded(false);
    setShowMoreMenu(false);
    showToast("Contact Added", name, { appId: "contact" });
  };

  const handleSelectContact = (id) => {
    setSelectedId(id);
    setIsEditing(false);
    setShowAboutExpanded(false);
    setShowMoreMenu(false);
    if (narrowLayout) {
      setMobileShowList(false);
    }
  };

  const primarySocials = selectedContact.socials?.slice(0, 4) || [];
  const moreLinks = selectedContact.moreLinks || RESUME_MORE_LINKS;

  return (
    <div
      ref={containerRef}
      className="relative flex-1 min-h-0 flex flex-col overflow-hidden bg-[#e7eaf2] dark:bg-[#111725]"
    >
      {/* Unified macOS Tahoe Contacts Toolbar */}
      <header
        onPointerDown={controls?.onHeaderPointerDown}
        onDoubleClick={controls?.onToggleMaximize}
        className="h-[44px] px-3 sm:px-3.5 flex items-center justify-between gap-2 shrink-0 select-none cursor-default border-b border-black/[0.08] dark:border-white/[0.08] bg-[#e5e8f0]/95 dark:bg-[#161e2f]/95"
      >
        {/* Left: Traffic Lights + Sidebar Toggle */}
        <div className="flex items-center gap-3 z-10">
          {!isMobile ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Close Contacts"
                onClick={controls?.onClose}
                className="w-3 h-3 rounded-full bg-[#ff5f57] hover:brightness-90 border border-black/12 shadow-inner flex items-center justify-center group"
              >
                <span className="text-[9px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                  ×
                </span>
              </button>
              <button
                type="button"
                aria-label="Minimize Contacts"
                onClick={controls?.onMinimize}
                className="w-3 h-3 rounded-full bg-[#febc2e] hover:brightness-90 border border-black/12 shadow-inner flex items-center justify-center group"
              >
                <span className="text-[9px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                  −
                </span>
              </button>
              <button
                type="button"
                aria-label={isMax ? "Exit Full Screen" : "Enter Full Screen"}
                onClick={controls?.onToggleMaximize}
                className="w-3 h-3 rounded-full bg-[#28c840] hover:brightness-90 border border-black/12 shadow-inner flex items-center justify-center group"
              >
                <span className="text-[8px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                  +
                </span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              aria-label="Close Contacts"
              onClick={controls?.onClose}
              className="w-7 h-7 rounded-full bg-black/[0.07] dark:bg-white/[0.1] flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {narrowLayout ? (
            <button
              type="button"
              onClick={() => setMobileShowList((v) => !v)}
              className="h-7 px-2.5 rounded-full border border-black/10 dark:border-white/15 bg-black/[0.04] dark:bg-white/[0.08] text-[12px] font-medium flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>{mobileShowList ? "Card" : "Contacts"}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowSidebar((v) => !v)}
              title={showSidebar ? "Hide Sidebar" : "Show Sidebar"}
              aria-label="Toggle contacts sidebar"
              className={`w-7 h-7 rounded-full border border-black/10 dark:border-white/14 flex items-center justify-center transition-colors ${
                showSidebar
                  ? "bg-black/[0.06] dark:bg-white/[0.1]"
                  : "bg-black/[0.03] dark:bg-white/[0.04] opacity-75 hover:opacity-100"
              }`}
            >
              <PanelLeft className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Right: Edit, Add (+), Search Pill */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (isEditing) {
                showToast("Saved", "Contact card updated", { appId: "contact" });
              }
              setIsEditing((v) => !v);
            }}
            className={`h-7 px-3 rounded-full border text-[12px] font-medium transition-colors ${
              isEditing
                ? "bg-[#2563eb] border-[#2563eb] text-white"
                : "border-black/10 dark:border-white/14 bg-black/[0.04] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14]"
            }`}
          >
            {isEditing ? "Done" : "Edit"}
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            aria-label="Add new contact"
            title="New Contact"
            className="w-7 h-7 rounded-full border border-black/10 dark:border-white/14 bg-black/[0.04] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] flex items-center justify-center transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>

          <div className="relative hidden xs:flex sm:flex items-center">
            <Search className="w-3.5 h-3.5 opacity-55 absolute left-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search"
              aria-label="Search contacts"
              className="w-28 sm:w-44 h-7 pl-7 pr-6 rounded-full text-[12px] border border-black/10 dark:border-white/14 bg-black/[0.04] dark:bg-white/[0.08] placeholder:text-[var(--text-tertiary)] outline-none focus:border-[#2563eb]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2 opacity-60 hover:opacity-100"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Split View: Sidebar List + Contact Poster Card */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {!narrowLayout && showSidebar && (
          <ContactSidebar
            contacts={contacts}
            selectedId={selectedContact.id}
            selectedContact={selectedContact}
            onSelect={handleSelectContact}
            onNewContact={() => setShowAddModal(true)}
            onShareCard={handleShareContact}
            onExportVCard={handleExportVCard}
            searchQuery={searchQuery}
            isMax={isMax}
            isMobile={false}
          />
        )}

        {narrowLayout && mobileShowList ? (
          <ContactSidebar
            contacts={contacts}
            selectedId={selectedContact.id}
            selectedContact={selectedContact}
            onSelect={handleSelectContact}
            onNewContact={() => setShowAddModal(true)}
            onShareCard={handleShareContact}
            onExportVCard={handleExportVCard}
            searchQuery={searchQuery}
            isMax={isMax}
            isMobile={true}
          />
        ) : (
          /* Right Atmospheric Contact Poster Card */
          <div className="flex-1 min-w-0 min-h-0 p-2 sm:p-3 flex flex-col overflow-hidden bg-[#dfe3ec] dark:bg-[#0d121d]">
            <div className="flex-1 min-h-0 rounded-[20px] overflow-y-auto os-scroll relative text-white border border-white/15 shadow-[0_18px_45px_rgba(0,0,0,0.38)]">
              <PosterBackdrop glowColor={selectedContact.posterGlow} />

              {/* Top-Right Share Floating Action */}
              <button
                type="button"
                onClick={() => handleShareContact(selectedContact)}
                title="Share Contact Card"
                aria-label="Share contact card"
                className="absolute top-3.5 right-3.5 z-20 w-8 h-8 rounded-[10px] bg-white/[0.11] hover:bg-white/[0.2] border border-white/[0.18] backdrop-blur-md flex items-center justify-center transition-colors"
              >
                <Share className="w-3.5 h-3.5 text-white" />
              </button>

              <div
                className={`relative z-10 mx-auto w-full flex flex-col ${
                  isMax
                    ? "max-w-[640px] px-7 py-7 gap-4"
                    : "max-w-[560px] px-4 sm:px-6 py-4 sm:py-5 gap-3"
                }`}
              >
                {/* Hero Header: Avatar on Left, Name + Role + Status Pill on Right */}
                <div className="flex flex-col sm:flex-row items-center sm:items-center gap-4 sm:gap-5 text-center sm:text-left pr-0 sm:pr-8">
                  <ContactAvatar contact={selectedContact} size="hero" />

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <h1
                      className={`font-bold tracking-tight text-white leading-tight ${
                        isMax ? "text-[28px] sm:text-[32px]" : "text-[23px] sm:text-[26px]"
                      }`}
                    >
                      {selectedContact.displayName || selectedContact.name}
                    </h1>

                    <p className="text-[12.5px] sm:text-[13.5px] text-white/80 font-medium leading-snug">
                      {selectedContact.role}
                    </p>

                    <div className="pt-0.5 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.12] backdrop-blur-md border border-white/[0.16] text-[11.5px] font-medium text-white/95 shadow-xs">
                        <span className="w-2 h-2 rounded-full bg-[#4ade80] shadow-[0_0_8px_#4ade80]" />
                        <span>
                          {selectedContact.availability || "Available for Opportunities"}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Primary Info Frosted Glass Table (Email, Phone, Location, Website) */}
                <div className="w-full rounded-[16px] bg-white/[0.08] backdrop-blur-xl border border-white/[0.15] divide-y divide-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] overflow-hidden">
                  {/* Email Row */}
                  {(selectedContact.email || isEditing) && (
                    <div className="px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="flex items-center gap-2.5 w-[86px] sm:w-[96px] shrink-0 text-white/65 text-[12.5px]">
                          <Mail className="w-3.5 h-3.5 shrink-0 opacity-80" />
                          <span>Email</span>
                        </div>
                        {isEditing ? (
                          <input
                            type="email"
                            value={selectedContact.email || ""}
                            onChange={(e) => handleUpdateField("email", e.target.value)}
                            className="flex-1 min-w-0 bg-black/25 rounded-md px-2 py-0.5 text-[12.5px] text-white outline-none border border-white/20"
                          />
                        ) : (
                          <a
                            href={`mailto:${selectedContact.email}`}
                            className="text-[13px] font-medium text-white hover:underline truncate"
                          >
                            {selectedContact.email}
                          </a>
                        )}
                      </div>
                      {!isEditing && selectedContact.email && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyField("email", "Email", selectedContact.email)
                          }
                          className="px-2.5 py-1 rounded-[8px] bg-white/[0.11] hover:bg-white/[0.2] border border-white/[0.14] text-[11.5px] font-medium text-white inline-flex items-center gap-1.5 shrink-0 transition-colors"
                        >
                          {copiedKey === "email" ? (
                            <>
                              <Check className="w-3 h-3 text-[#4ade80]" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3 opacity-85" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  )}

                  {/* Phone Row */}
                  {(selectedContact.phone || isEditing) && (
                    <div className="px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="flex items-center gap-2.5 w-[86px] sm:w-[96px] shrink-0 text-white/65 text-[12.5px]">
                          <Phone className="w-3.5 h-3.5 shrink-0 opacity-80" />
                          <span>Phone</span>
                        </div>
                        {isEditing ? (
                          <input
                            type="tel"
                            value={selectedContact.phone || ""}
                            onChange={(e) => handleUpdateField("phone", e.target.value)}
                            className="flex-1 min-w-0 bg-black/25 rounded-md px-2 py-0.5 text-[12.5px] text-white outline-none border border-white/20"
                          />
                        ) : (
                          <a
                            href={`tel:${String(selectedContact.phone).replace(/[^\d+]/g, "")}`}
                            className="text-[13px] font-medium text-white hover:underline truncate"
                          >
                            {selectedContact.phone}
                          </a>
                        )}
                      </div>
                      {!isEditing && selectedContact.phone && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyField("phone", "Phone", selectedContact.phone)
                          }
                          className="px-2.5 py-1 rounded-[8px] bg-white/[0.11] hover:bg-white/[0.2] border border-white/[0.14] text-[11.5px] font-medium text-white inline-flex items-center gap-1.5 shrink-0 transition-colors"
                        >
                          {copiedKey === "phone" ? (
                            <>
                              <Check className="w-3 h-3 text-[#4ade80]" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3 opacity-85" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  )}

                  {/* Location Row */}
                  {(selectedContact.location || isEditing) && (
                    <div className="px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="flex items-center gap-2.5 w-[86px] sm:w-[96px] shrink-0 text-white/65 text-[12.5px]">
                          <MapPin className="w-3.5 h-3.5 shrink-0 opacity-80" />
                          <span>Location</span>
                        </div>
                        {isEditing ? (
                          <input
                            type="text"
                            value={selectedContact.location || ""}
                            onChange={(e) => handleUpdateField("location", e.target.value)}
                            className="flex-1 min-w-0 bg-black/25 rounded-md px-2 py-0.5 text-[12.5px] text-white outline-none border border-white/20"
                          />
                        ) : (
                          <span className="text-[13px] font-medium text-white truncate">
                            {selectedContact.location}
                          </span>
                        )}
                      </div>
                      {!isEditing && selectedContact.location && (
                        <button
                          type="button"
                          onClick={() => handleOpenMaps(selectedContact.location)}
                          className="px-2.5 py-1 rounded-[8px] bg-white/[0.11] hover:bg-white/[0.2] border border-white/[0.14] text-[11.5px] font-medium text-white inline-flex items-center gap-1.5 shrink-0 transition-colors"
                        >
                          <Send className="w-3 h-3 opacity-85" />
                          <span className="hidden xs:inline">Open in Maps</span>
                          <span className="xs:hidden">Maps</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Website Row */}
                  {(selectedContact.website || isEditing) && (
                    <div className="px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="flex items-center gap-2.5 w-[86px] sm:w-[96px] shrink-0 text-white/65 text-[12.5px]">
                          <Globe className="w-3.5 h-3.5 shrink-0 opacity-80" />
                          <span>Website</span>
                        </div>
                        {isEditing ? (
                          <input
                            type="text"
                            value={selectedContact.website || ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              handleUpdateField("website", val);
                              handleUpdateField(
                                "websiteUrl",
                                val.startsWith("http") ? val : `https://${val}`
                              );
                            }}
                            className="flex-1 min-w-0 bg-black/25 rounded-md px-2 py-0.5 text-[12.5px] text-white outline-none border border-white/20"
                          />
                        ) : (
                          <a
                            href={selectedContact.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[13px] font-medium text-white hover:underline truncate"
                          >
                            {selectedContact.website}
                          </a>
                        )}
                      </div>
                      {!isEditing && selectedContact.websiteUrl && (
                        <a
                          href={selectedContact.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-[8px] bg-white/[0.11] hover:bg-white/[0.2] border border-white/[0.14] text-[11.5px] font-medium text-white inline-flex items-center gap-1.5 shrink-0 transition-colors"
                        >
                          <ExternalLink className="w-3 h-3 opacity-85" />
                          <span>Open</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>

                {/* About Me Frosted Glass Card */}
                <div className="w-full rounded-[16px] bg-white/[0.08] backdrop-blur-xl border border-white/[0.15] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => {
                      if (!isEditing) setShowAboutExpanded((v) => !v);
                    }}
                    className="w-full px-3.5 sm:px-4 pt-3 pb-2.5 text-left hover:bg-white/[0.04] transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[13.5px] font-semibold text-white">
                        <User className="w-4 h-4 text-white/75" />
                        <span>About Me</span>
                      </div>
                      {!isEditing && (
                        <ChevronRight
                          className={`w-4 h-4 text-white/60 transition-transform ${
                            showAboutExpanded ? "rotate-90" : ""
                          }`}
                        />
                      )}
                    </div>

                    {isEditing ? (
                      <textarea
                        rows={3}
                        onClick={(e) => e.stopPropagation()}
                        value={selectedContact.notes || ""}
                        onChange={(e) => handleUpdateField("notes", e.target.value)}
                        className="mt-2 w-full bg-black/25 rounded-lg px-2.5 py-1.5 text-[12px] text-white outline-none border border-white/20 resize-none"
                      />
                    ) : (
                      <p className="mt-1.5 text-[12px] sm:text-[12.5px] leading-relaxed text-white/80">
                        {selectedContact.notes}
                      </p>
                    )}
                  </button>

                  {/* Expandable Resume Snapshot inside About Me */}
                  {showAboutExpanded && !isEditing && selectedContact.isMyCard && (
                    <div className="px-3.5 sm:px-4 pb-3.5 pt-2 border-t border-white/[0.1] space-y-3 text-[11.5px]">
                      {/* Experience */}
                      <div>
                        <div className="flex items-center gap-1.5 font-semibold text-[#7dd3fc] mb-1">
                          <Briefcase className="w-3.5 h-3.5" />
                          <span>Experience</span>
                        </div>
                        <div className="space-y-1.5 text-white/85">
                          {(selectedContact.experiences || []).map((exp) => (
                            <div
                              key={exp.id}
                              className="flex flex-wrap items-baseline justify-between gap-x-2"
                            >
                              <span>
                                <strong className="text-white">{exp.jobTitle || exp.role}</strong> ·{" "}
                                {exp.company}
                              </span>
                              <span className="text-white/60 text-[11px]">{exp.period}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Education */}
                      <div>
                        <div className="flex items-center gap-1.5 font-semibold text-[#7dd3fc] mb-1">
                          <GraduationCap className="w-3.5 h-3.5" />
                          <span>Education</span>
                        </div>
                        <div className="space-y-1 text-white/85">
                          {(selectedContact.educations || []).map((edu) => (
                            <div
                              key={edu.id}
                              className="flex flex-wrap items-baseline justify-between gap-x-2"
                            >
                              <span>
                                <strong className="text-white">{edu.institution}</strong> —{" "}
                                {edu.degree}
                              </span>
                              <span className="text-white/60 text-[11px]">{edu.period}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Achievements */}
                      <div>
                        <div className="flex items-center gap-1.5 font-semibold text-[#7dd3fc] mb-1">
                          <Trophy className="w-3.5 h-3.5" />
                          <span>Achievements</span>
                        </div>
                        <ul className="space-y-0.5 text-white/85 list-disc pl-4">
                          {(selectedContact.achievements || []).map((ach) => (
                            <li key={ach.id}>
                              <a
                                href={ach.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:underline hover:text-white"
                              >
                                {ach.title}
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="pt-1 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => openWindow("resume")}
                          className="px-3 py-1.5 rounded-[9px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-[11.5px] font-medium inline-flex items-center gap-1.5 transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Open Full Resume</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Quick Social & Actions Row */}
                {selectedContact.isMyCard ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {primarySocials.map((s) => (
                        <a
                          key={s.id}
                          href={s.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-9 px-2.5 rounded-[12px] bg-white/[0.08] hover:bg-white/[0.16] border border-white/[0.14] backdrop-blur-md flex items-center justify-center gap-2 text-[12px] font-medium text-white transition-colors"
                        >
                          <img src={s.icon} alt="" className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{s.text}</span>
                        </a>
                      ))}

                      <button
                        type="button"
                        onClick={() => setShowMoreMenu((v) => !v)}
                        className={`h-9 px-2.5 rounded-[12px] border backdrop-blur-md flex items-center justify-center gap-1.5 text-[12px] font-medium text-white transition-colors ${
                          showMoreMenu
                            ? "bg-[#2563eb]/85 border-[#60a5fa]/60"
                            : "bg-white/[0.08] hover:bg-white/[0.16] border-white/[0.14]"
                        }`}
                      >
                        <MoreHorizontal className="w-4 h-4 shrink-0" />
                        <span>More</span>
                      </button>
                    </div>

                    {/* More Links & Projects Popover Drawer */}
                    {showMoreMenu && (
                      <div className="rounded-[16px] bg-[#0e172a]/90 backdrop-blur-xl border border-white/[0.16] p-3 space-y-2.5 shadow-xl">
                        <div className="flex items-center justify-between">
                          <span className="text-[11.5px] font-semibold text-white/75 uppercase tracking-wider">
                            Projects, Resume &amp; Quick Links
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openWindow("resume")}
                              className="px-2.5 py-1 rounded-[8px] bg-white/[0.1] hover:bg-white/[0.18] text-[11px] font-medium text-white inline-flex items-center gap-1"
                            >
                              <FileText className="w-3 h-3" />
                              <span>Resume PDF</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleExportVCard(selectedContact)}
                              className="px-2.5 py-1 rounded-[8px] bg-white/[0.1] hover:bg-white/[0.18] text-[11px] font-medium text-white inline-flex items-center gap-1"
                            >
                              <Download className="w-3 h-3" />
                              <span>vCard</span>
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {moreLinks.map((item) => (
                            <a
                              key={item.id}
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-2 rounded-[10px] bg-white/[0.06] hover:bg-white/[0.14] border border-white/[0.08] flex items-center justify-between gap-2 transition-colors"
                            >
                              <div className="min-w-0">
                                <div className="text-[12px] font-medium text-white truncate">
                                  {item.label}
                                </div>
                                <div className="text-[10.5px] text-white/60 truncate">
                                  {item.subtitle}
                                </div>
                              </div>
                              <ArrowUpRight className="w-3.5 h-3.5 text-white/65 shrink-0" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {selectedContact.targetWindow && (
                      <button
                        type="button"
                        onClick={() => openWindow(selectedContact.targetWindow)}
                        className="h-9 px-3 rounded-[12px] bg-[#2563eb]/85 hover:bg-[#2563eb] border border-white/[0.18] backdrop-blur-md flex items-center justify-center gap-2 text-[12px] font-medium text-white transition-colors"
                      >
                        <span>
                          Open {selectedContact.displayName || selectedContact.name}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {selectedContact.websiteUrl && (
                      <a
                        href={selectedContact.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-3 rounded-[12px] bg-white/[0.08] hover:bg-white/[0.16] border border-white/[0.14] backdrop-blur-md flex items-center justify-center gap-2 text-[12px] font-medium text-white transition-colors"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>Visit {selectedContact.website}</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add Contact Modal */}
      {showAddModal && (
        <AddContactModal
          onClose={() => setShowAddModal(false)}
          onAdd={handleAddContact}
        />
      )}
    </div>
  );
}

export default function ContactWindow() {
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <WindowFrame
      windowId="contact"
      title="Contacts — Sourav Dubey"
      hideTitleBar={true}
      widthClass={isMobile ? "w-[calc(100vw-12px)]" : "w-[min(94vw,880px)]"}
      heightClass={isMobile ? "h-[calc(100dvh-116px)]" : "h-[min(86dvh,640px)]"}
      initialPosition={{ top: 60, left: 130 }}
    >
      <ContactBody />
    </WindowFrame>
  );
}
