import { TERMINAL_LIMITS, TERMINAL_STORAGE_KEYS } from "../config/terminal.config.js";

export class CommandHistory {
  constructor(options = {}) {
    this.maxSize = options.maxSize || TERMINAL_LIMITS.MAX_HISTORY_ITEMS;
    this.storageKey = options.storageKey || TERMINAL_STORAGE_KEYS.HISTORY;
    this.persistent = options.persistent !== false;
    this.entries = [];
    this.cursor = -1;
    if (this.persistent) {
      this.load();
    }
  }

  load() {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
      const raw = window.localStorage.getItem(this.storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        this.entries = parsed
          .filter((item) => item && typeof item.command === "string")
          .slice(-this.maxSize);
        this.cursor = this.entries.length;
      }
    } catch {
      // Ignore corrupt storage
    }
  }

  save() {
    if (!this.persistent || typeof window === "undefined" || !window.localStorage) return;
    try {
      window.localStorage.setItem(this.storageKey, JSON.stringify(this.entries.slice(-this.maxSize)));
    } catch {
      // Ignore storage quota issues
    }
  }

  setPersistent(enabled) {
    this.persistent = Boolean(enabled);
    if (this.persistent) {
      this.save();
    }
  }

  add(command) {
    const trimmed = String(command || "").trim();
    if (!trimmed) {
      this.cursor = this.entries.length;
      return;
    }

    const last = this.entries[this.entries.length - 1];
    if (last && last.command === trimmed) {
      last.timestamp = Date.now();
      this.cursor = this.entries.length;
      this.save();
      return;
    }

    this.entries.push({
      id: this.entries.length + 1,
      command: trimmed,
      timestamp: Date.now(),
    });

    if (this.entries.length > this.maxSize) {
      this.entries = this.entries.slice(-this.maxSize);
    }

    this.cursor = this.entries.length;
    this.save();
  }

  resetCursor() {
    this.cursor = this.entries.length;
  }

  previous(currentDraft = "") {
    if (this.entries.length === 0) return currentDraft;
    if (this.cursor > 0) {
      this.cursor -= 1;
    } else {
      this.cursor = 0;
    }
    return this.entries[this.cursor]?.command ?? currentDraft;
  }

  next() {
    if (this.entries.length === 0) return "";
    if (this.cursor < this.entries.length - 1) {
      this.cursor += 1;
      return this.entries[this.cursor]?.command ?? "";
    }
    this.cursor = this.entries.length;
    return "";
  }

  search(query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return [];
    const seen = new Set();
    const matches = [];
    for (let i = this.entries.length - 1; i >= 0; i -= 1) {
      const cmd = this.entries[i].command;
      if (cmd.toLowerCase().includes(q) && !seen.has(cmd)) {
        seen.add(cmd);
        matches.push(this.entries[i]);
      }
    }
    return matches;
  }

  list() {
    return [...this.entries];
  }

  clear() {
    this.entries = [];
    this.cursor = 0;
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        window.localStorage.removeItem(this.storageKey);
      } catch {
        // Ignore
      }
    }
  }
}
