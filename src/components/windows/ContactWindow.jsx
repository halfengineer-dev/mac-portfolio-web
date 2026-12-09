import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Globe,
  Mail,
  MapPin,
  PanelLeft,
  Plus,
  Search,
  Share2,
  X,
} from "lucide-react";
import { useDesktopStore } from "../../store/desktopStore";
import WindowFrame from "./WindowFrame";
import { useWindowFrameControls } from "./windowControlsContext";
import { DEFAULT_CONTACTS, buildCmsContacts } from "./contactData";
import { useCmsStore } from "../../store/cmsStore";
import MouseMemojiAvatar from "./MouseMemojiAvatar";

function ContactAvatar({ contact, size = "sm" }) {
  const dim =
    size === "hero-lg"
      ? "w-28 h-28 sm:w-32 sm:h-32 text-[34px]"
      : size === "hero-sm"
      ? "w-[68px] h-[68px] text-[22px]"
      : size === "mini"
      ? "w-7 h-7 text-[10px]"
      : "w-8 h-8 text-[12px]";

  if (contact.avatarType === "memoji") {
    return <MouseMemojiAvatar className={dim} />;
  }

  if (contact.avatarType === "img" && contact.avatarSrc) {
    return (
      <img
        src={contact.avatarSrc}
        alt={contact.displayName || contact.name || ""}
        className={`${dim} rounded-full object-cover shrink-0 shadow-md ring-1 ring-white/15`}
      />
    );
  }

  if (contact.avatarType === "icon" && contact.iconSrc) {
    const iconDim =
      size === "hero-lg"
        ? "w-14 h-14"
        : size === "hero-sm"
        ? "w-8 h-8"
        : "w-4 h-4";
    return (
      <div
        style={{ background: contact.avatarBg || "#4a4d60" }}
        className={`${dim} rounded-full flex items-center justify-center shrink-0 shadow-md ring-1 ring-white/15`}
      >
        <img src={contact.iconSrc} alt="" className={iconDim} />
      </div>
    );
  }

  return (
    <div
      style={{ background: contact.avatarBg || "#4d5066" }}
      className={`${dim} rounded-full flex items-center justify-center shrink-0 font-semibold text-white tracking-tight shadow-sm ring-1 ring-white/15`}
    >
      {contact.initials || contact.name.slice(0, 2).toUpperCase()}
    </div>
  );
}

function ContactSidebar({
  contacts,
  selectedId,
  onSelect,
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
    const others = filtered
      .filter((c) => !c.isMyCard)
      .sort((a, b) => a.name.localeCompare(b.name));

    const alphaGroups = [];
    let currentLetter = null;
    for (const c of others) {
      const letter = (c.section || c.name[0] || "#").toUpperCase();
      if (letter !== currentLetter) {
        currentLetter = letter;
        alphaGroups.push({ letter, items: [c] });
      } else {
        alphaGroups[alphaGroups.length - 1].items.push(c);
      }
    }

    return { myCards, alphaGroups };
  }, [contacts, searchQuery]);

  const widthClass = isMobile
    ? "w-full flex-1"
    : isMax
    ? "w-[300px] lg:w-[340px] shrink-0"
    : "w-[220px] sm:w-[248px] shrink-0";

  return (
    <aside
      aria-label="Contacts list"
      className={`${widthClass} flex flex-col min-h-0 border-r border-black/10 dark:border-white/10 bg-[#eceef2]/95 dark:bg-[#222427]`}
    >
      <div className="flex-1 overflow-y-auto os-scroll px-2.5 pb-4 pt-1 space-y-2">
        {/* My Card Section */}
        {grouped.myCards.length > 0 && (
          <div className="space-y-1">
            {grouped.myCards.map((c) => {
              const active = c.id === selectedId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelect(c.id)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[10px] text-left transition-colors ${
                    active
                      ? "bg-[#156be0] text-white shadow-xs"
                      : "hover:bg-black/[0.06] dark:hover:bg-white/[0.06]"
                  }`}
                >
                  <ContactAvatar contact={c} size="sm" />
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

        {/* Alphabetical Contact Sections */}
        {grouped.alphaGroups.map((group) => (
          <div key={group.letter} className="pt-1">
            <div className="px-2.5 pb-1 text-[10.5px] font-semibold text-[var(--text-tertiary)] border-b border-black/[0.08] dark:border-white/[0.09]">
              {group.letter}
            </div>
            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
              {group.items.map((c) => {
                const active = c.id === selectedId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelect(c.id)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-left transition-colors ${
                      active
                        ? "bg-[#156be0] text-white rounded-[10px]"
                        : "hover:bg-black/[0.05] dark:hover:bg-white/[0.06] rounded-[8px]"
                    }`}
                  >
                    <ContactAvatar contact={c} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-medium leading-tight truncate">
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
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {grouped.myCards.length === 0 && grouped.alphaGroups.length === 0 && (
          <div className="py-10 px-4 text-center text-[12px] text-[var(--text-tertiary)]">
            No contacts matching &ldquo;{searchQuery}&rdquo;
          </div>
        )}
      </div>
    </aside>
  );
}

function AddContactModal({ onClose, onAdd }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [notes, setNotes] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onAdd({
      name: trimmed,
      email: email.trim() || "contact@example.com",
      role: role.trim() || "Saved Contact",
      notes: notes.trim() || "Added from Contacts.",
    });
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-40 bg-black/40 backdrop-blur-[3px] flex items-center justify-center p-4"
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
  const [selectedId, setSelectedId] = useState(cmsContacts[0]?.id || DEFAULT_CONTACTS[0].id);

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
  const [copiedEmail, setCopiedEmail] = useState(false);

  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );
  const [isCompactWidth, setIsCompactWidth] = useState(false);
  const containerRef = useRef(null);
  // On mobile/narrow width, start directly on the Contact Card so all details are immediately visible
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
      const width = entries[0]?.contentRect?.width ?? 840;
      setIsCompactWidth(width < 560);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const narrowLayout = isMobile || isCompactWidth;

  const selectedContact =
    contacts.find((c) => c.id === selectedId) || contacts[0];

  const isMax = Boolean(controls?.isMaximized);

  const handleCopyEmail = (email) => {
    navigator.clipboard?.writeText(email).catch(() => {});
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 1600);
    showToast("Email Copied", email, { appId: "contact" });
  };

  const handleShareContact = (contact) => {
    const summary = [
      contact.displayName || contact.name,
      contact.role,
      `Email: ${contact.email}`,
      contact.websiteUrl ? `Web: ${contact.websiteUrl}` : null,
      contact.location ? `Location: ${contact.location}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    navigator.clipboard?.writeText(summary).catch(() => {});
    showToast("Contact Shared", `${contact.displayName || contact.name} card copied`, {
      appId: "contact",
    });
  };

  const handleSendMessage = (contact) => {
    navigator.clipboard?.writeText(contact.email).catch(() => {});
    showToast("Ready to Message", `Opening mail for ${contact.email}`, {
      appId: "contact",
    });
    if (typeof window !== "undefined") {
      window.open(`mailto:${contact.email}`, "_blank", "noopener,noreferrer");
    }
  };

  const handleToggleShareVisibility = (contactId) => {
    const target = contacts.find((c) => c.id === contactId);
    if (!target) return;
    const next =
      target.sharedLabel === "Contacts Only" ? "Always Ask" : "Contacts Only";
    showToast("Name & Photo Sharing", `Set to ${next}`, { appId: "contact" });
    setLocalOverrides((prev) => ({
      ...prev,
      [contactId]: { ...(prev[contactId] || {}), sharedLabel: next },
    }));
  };

  const handleUpdateField = (field, value) => {
    setLocalOverrides((prev) => ({
      ...prev,
      [selectedContact.id]: { ...(prev[selectedContact.id] || {}), [field]: value },
    }));
  };

  const handleAddContact = ({ name, email, role, notes }) => {
    const id = `custom-${Date.now()}`;
    const initials = name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("");
    const newContact = {
      id,
      name,
      subtitle: role,
      section: name[0]?.toUpperCase() || "#",
      avatarType: "initials",
      initials: initials || "NC",
      avatarBg: "linear-gradient(145deg, #52576b 0%, #373a48 100%)",
      role,
      location: "Saved Contact",
      email,
      emailLabel: "home",
      website: "",
      websiteUrl: "",
      sharedLabel: "Contacts Only",
      notes,
      posterGradient: "linear-gradient(180deg, #324725 0%, #26381d 48%, #1c2a15 100%)",
      posterGlow: "rgba(114, 194, 96, 0.16)",
      accentLabelColor: "#6fd163",
    };
    setCustomContacts((prev) => [...prev, newContact]);
    setSelectedId(id);
    setMobileShowList(false);
    showToast("Contact Added", name, { appId: "contact" });
  };

  const handleSelectContact = (id) => {
    setSelectedId(id);
    setIsEditing(false);
    if (narrowLayout) {
      setMobileShowList(false);
    }
  };

  const labelColor = selectedContact.accentLabelColor || "#6fd163";

  return (
    <div
      ref={containerRef}
      className="relative flex-1 min-h-0 flex flex-col overflow-hidden bg-[#eceef2] dark:bg-[#1e2022]"
    >
      {/* Unified macOS Tahoe Contacts Toolbar */}
      <header
        onPointerDown={controls?.onHeaderPointerDown}
        onDoubleClick={controls?.onToggleMaximize}
        className="h-[44px] px-3 sm:px-3.5 flex items-center justify-between gap-2 shrink-0 select-none cursor-default border-b border-black/[0.07] dark:border-white/[0.08] bg-[#e6e8ed]/90 dark:bg-[#222427]/95"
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
                ? "bg-[#0a84ff] border-[#0a84ff] text-white"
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
              className="w-28 sm:w-44 h-7 pl-7 pr-6 rounded-full text-[12px] border border-black/10 dark:border-white/14 bg-black/[0.04] dark:bg-white/[0.08] placeholder:text-[var(--text-tertiary)] outline-none focus:border-[#0a84ff]"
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
            onSelect={handleSelectContact}
            searchQuery={searchQuery}
            isMax={isMax}
            isMobile={false}
          />
        )}

        {narrowLayout && mobileShowList ? (
          <ContactSidebar
            contacts={contacts}
            selectedId={selectedContact.id}
            onSelect={handleSelectContact}
            searchQuery={searchQuery}
            isMax={isMax}
            isMobile={true}
          />
        ) : (
          /* Right Contact Card Area */
          <div className="flex-1 min-w-0 min-h-0 p-2 sm:p-3 flex flex-col overflow-hidden bg-[#e4e6eb] dark:bg-[#191b1e]">
            <div
              className="flex-1 min-h-0 rounded-[18px] overflow-y-auto os-scroll relative text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_10px_28px_rgba(0,0,0,0.22)]"
              style={{ background: selectedContact.posterGradient }}
            >
              {/* Soft Top Radial Glow behind Memoji / Avatar */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-44"
                style={{
                  background: `radial-gradient(circle at 50% 24%, ${
                    selectedContact.posterGlow || "rgba(114, 194, 96, 0.18)"
                  }, transparent 65%)`,
                }}
              />

              {/* Card Inner Content: compact enough when non-maximized ("minimized") so ALL details show immediately */}
              <div
                className={`relative z-10 mx-auto w-full flex flex-col items-center ${
                  isMax
                    ? "max-w-[540px] px-6 py-6 space-y-3"
                    : "max-w-[470px] px-3.5 py-2.5 space-y-1.5"
                }`}
              >
                {/* Avatar + Name + Role/Location */}
                <div className="flex flex-col items-center text-center">
                  <ContactAvatar
                    contact={selectedContact}
                    size={isMax ? "hero-lg" : "hero-sm"}
                  />

                  <h1
                    className={`font-bold tracking-tight text-white leading-tight ${
                      isMax ? "mt-3 text-[25px]" : "mt-1.5 text-[19px]"
                    }`}
                  >
                    {selectedContact.name}
                  </h1>

                  <p
                    className={`text-white/75 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 leading-snug ${
                      isMax ? "mt-1 text-[12px]" : "mt-0.5 text-[11px]"
                    }`}
                  >
                    <span>{selectedContact.role}</span>
                    {selectedContact.location && (
                      <>
                        <span aria-hidden="true" className="opacity-45">
                          ·
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-white/80">
                          <MapPin className="w-3 h-3 opacity-80" />
                          {selectedContact.location}
                        </span>
                      </>
                    )}
                  </p>
                </div>

                {/* Shared Name and Photo Pill */}
                <button
                  type="button"
                  onClick={() => handleToggleShareVisibility(selectedContact.id)}
                  className={`w-full rounded-[12px] bg-white/[0.09] hover:bg-white/[0.13] border border-white/[0.07] flex items-center justify-between gap-2.5 text-left transition-colors ${
                    isMax ? "px-3.5 py-2.5" : "px-3 py-1.5"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ContactAvatar contact={selectedContact} size="mini" />
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-medium text-white leading-tight">
                        Shared Name and Photo
                      </div>
                      <div
                        style={{ color: labelColor }}
                        className="text-[11px] font-medium leading-tight mt-0.5"
                      >
                        {selectedContact.sharedLabel || "Contacts Only"}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-white/60 shrink-0" />
                </button>

                {/* Primary Details Group (Email, Website/Location, Social Profiles, Notes) */}
                <div className="w-full rounded-[12px] bg-white/[0.08] border border-white/[0.07] divide-y divide-white/[0.08] overflow-hidden">
                  {/* Email Row */}
                  <div
                    className={`flex items-center justify-between gap-2 ${
                      isMax ? "px-3.5 py-2.5" : "px-3 py-1.5"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div
                        style={{ color: labelColor }}
                        className="text-[11px] font-medium leading-tight"
                      >
                        {selectedContact.emailLabel || "home"}
                      </div>
                      {isEditing ? (
                        <input
                          type="email"
                          value={selectedContact.email}
                          onChange={(e) => handleUpdateField("email", e.target.value)}
                          className="mt-0.5 w-full bg-black/25 rounded px-2 py-0.5 text-[12.5px] text-white outline-none border border-white/20"
                        />
                      ) : (
                        <div className="text-[12.5px] text-white font-medium truncate">
                          {selectedContact.email}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyEmail(selectedContact.email)}
                        title="Copy email"
                        aria-label="Copy email address"
                        className="w-7 h-7 rounded-full bg-white/[0.14] hover:bg-white/[0.24] flex items-center justify-center transition-colors"
                      >
                        {copiedEmail ? (
                          <Check className="w-3.5 h-3.5 text-[#7cf06e]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-white" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSendMessage(selectedContact)}
                        title="Send email"
                        aria-label="Send email"
                        className="w-7 h-7 rounded-full bg-white/[0.14] hover:bg-white/[0.24] flex items-center justify-center transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5 text-white" />
                      </button>
                    </div>
                  </div>

                  {/* Website + Availability / Location Row */}
                  {(selectedContact.website || selectedContact.availability) && (
                    <div
                      className={`grid grid-cols-1 sm:grid-cols-2 gap-2 ${
                        isMax ? "px-3.5 py-2.5" : "px-3 py-1.5"
                      }`}
                    >
                      {selectedContact.website && (
                        <div className="min-w-0">
                          <div
                            style={{ color: labelColor }}
                            className="text-[11px] font-medium leading-tight"
                          >
                            website
                          </div>
                          <a
                            href={selectedContact.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[12px] text-white/95 hover:underline inline-flex items-center gap-1 truncate max-w-full"
                          >
                            <Globe className="w-3 h-3 opacity-75 shrink-0" />
                            <span className="truncate">{selectedContact.website}</span>
                          </a>
                        </div>
                      )}
                      <div className="min-w-0">
                        <div
                          style={{ color: labelColor }}
                          className="text-[11px] font-medium leading-tight"
                        >
                          {selectedContact.availability ? "status" : "location"}
                        </div>
                        <div className="text-[12px] text-white/90 truncate">
                          {selectedContact.availability || selectedContact.location}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Social Links Row (All 4 Portfolio Socials directly accessible) */}
                  {selectedContact.socials && selectedContact.socials.length > 0 && (
                    <div className={isMax ? "px-3.5 py-2.5" : "px-3 py-1.5"}>
                      <div
                        style={{ color: labelColor }}
                        className="text-[11px] font-medium leading-tight mb-1"
                      >
                        social profiles
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {selectedContact.socials.map((s) => (
                          <a
                            key={s.id}
                            href={s.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-1 rounded-[8px] bg-white/[0.1] hover:bg-white/[0.18] border border-white/[0.08] flex items-center justify-between gap-1 text-[11.5px] font-medium text-white transition-colors"
                          >
                            <span className="flex items-center gap-1.5 min-w-0">
                              <img src={s.icon} alt="" className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{s.text}</span>
                            </span>
                            <ArrowUpRight className="w-3 h-3 opacity-70 shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Notes Row */}
                  <div className={isMax ? "px-3.5 py-2.5" : "px-3 py-1.5"}>
                    <div
                      style={{ color: labelColor }}
                      className="text-[11px] font-medium leading-tight"
                    >
                      Notes
                    </div>
                    {isEditing ? (
                      <textarea
                        rows={2}
                        value={selectedContact.notes}
                        onChange={(e) => handleUpdateField("notes", e.target.value)}
                        className="mt-1 w-full bg-black/25 rounded px-2 py-1 text-[12px] text-white outline-none border border-white/20 resize-none"
                      />
                    ) : (
                      <p className="mt-0.5 text-[11.5px] leading-snug text-white/85">
                        {selectedContact.notes}
                      </p>
                    )}
                  </div>
                </div>

                {/* Action Group 1: Send Message / Share Contact */}
                <div className="w-full rounded-[12px] bg-white/[0.08] border border-white/[0.07] divide-y divide-white/[0.08] overflow-hidden text-[12.5px] font-medium">
                  <button
                    type="button"
                    onClick={() => handleSendMessage(selectedContact)}
                    className={`w-full text-left flex items-center justify-between hover:bg-white/[0.07] transition-colors ${
                      isMax ? "px-3.5 py-2.5" : "px-3 py-1.5"
                    }`}
                  >
                    <span>Send Message</span>
                    <Mail className="w-3.5 h-3.5 text-white/60" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShareContact(selectedContact)}
                    className={`w-full text-left flex items-center justify-between hover:bg-white/[0.07] transition-colors ${
                      isMax ? "px-3.5 py-2.5" : "px-3 py-1.5"
                    }`}
                  >
                    <span>Share Contact</span>
                    <Share2 className="w-3.5 h-3.5 text-white/60" />
                  </button>
                </div>

                {/* Action Group 2: View Resume or Open Project/Link */}
                <div className="w-full rounded-[12px] bg-white/[0.08] border border-white/[0.07] overflow-hidden text-[12.5px] font-medium">
                  {selectedContact.isMyCard ? (
                    <button
                      type="button"
                      onClick={() => openWindow("resume")}
                      className={`w-full text-left flex items-center justify-between hover:bg-white/[0.07] transition-colors ${
                        isMax ? "px-3.5 py-2.5" : "px-3 py-1.5"
                      }`}
                    >
                      <span>View Resume</span>
                      <FileText className="w-3.5 h-3.5 text-white/60" />
                    </button>
                  ) : selectedContact.targetWindow ? (
                    <button
                      type="button"
                      onClick={() => openWindow(selectedContact.targetWindow)}
                      className={`w-full text-left flex items-center justify-between hover:bg-white/[0.07] transition-colors ${
                        isMax ? "px-3.5 py-2.5" : "px-3 py-1.5"
                      }`}
                    >
                      <span>Open Project in Finder</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-white/60" />
                    </button>
                  ) : (
                    <a
                      href={selectedContact.websiteUrl || "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`w-full text-left flex items-center justify-between hover:bg-white/[0.07] transition-colors ${
                        isMax ? "px-3.5 py-2.5" : "px-3 py-1.5"
                      }`}
                    >
                      <span>Open {selectedContact.name}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-white/60" />
                    </a>
                  )}
                </div>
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
      widthClass={isMobile ? "w-[calc(100vw-12px)]" : "w-[min(94vw,840px)]"}
      heightClass={isMobile ? "h-[calc(100dvh-116px)]" : "h-[min(86dvh,600px)]"}
      initialPosition={{ top: 68, left: 150 }}
    >
      <ContactBody />
    </WindowFrame>
  );
}
