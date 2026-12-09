export const TERMINAL_LIMITS = {
  MAX_VFS_NODES: 1500,
  MAX_FILE_SIZE_BYTES: 256 * 1024, // 256 KB per virtual file
  MAX_HISTORY_ITEMS: 500,
  MAX_OUTPUT_LINES: 1500,
  MAX_PIPE_SEGMENTS: 16,
  MAX_CHAIN_COMMANDS: 24,
  MAX_EXECUTION_STEPS: 2000,
  MAX_TABS: 12,
};

export const TERMINAL_STORAGE_KEYS = {
  SETTINGS: "sd_terminal_settings_v1",
  HISTORY: "sd_terminal_history_v1",
  SESSION: "sd_terminal_session_v1",
  VFS_FALLBACK: "sd_terminal_vfs_v1",
};

export const TERMINAL_THEMES = {
  "macos-default": {
    id: "macos-default",
    name: "macOS Default",
    appearance: "dark",
    background: "#111318",
    foreground: "#E6EAF0",
    muted: "#8B93A1",
    prompt: "#4ADE80",
    directory: "#60A5FA",
    executable: "#A78BFA",
    success: "#4ADE80",
    error: "#FF6B6B",
    warning: "#FBBF24",
    info: "#38BDF8",
    cursor: "#E6EAF0",
    selection: "rgba(96, 165, 250, 0.32)",
  },
  pro: {
    id: "pro",
    name: "Pro",
    appearance: "dark",
    background: "#0B0C10",
    foreground: "#F2F4F8",
    muted: "#8891A0",
    prompt: "#5CE694",
    directory: "#6BA6FF",
    executable: "#C084FC",
    success: "#5CE694",
    error: "#FF6E6E",
    warning: "#FACC15",
    info: "#67E8F9",
    cursor: "#F2F4F8",
    selection: "rgba(107, 166, 255, 0.3)",
  },
  homebrew: {
    id: "homebrew",
    name: "Homebrew",
    appearance: "dark",
    background: "#070D08",
    foreground: "#39FF14",
    muted: "#24A148",
    prompt: "#4ADE80",
    directory: "#86EFAC",
    executable: "#BBF7D0",
    success: "#4ADE80",
    error: "#FF6B6B",
    warning: "#FDE047",
    info: "#6EE7B7",
    cursor: "#39FF14",
    selection: "rgba(57, 255, 20, 0.25)",
  },
  ocean: {
    id: "ocean",
    name: "Ocean",
    appearance: "dark",
    background: "#162133",
    foreground: "#E5EDF8",
    muted: "#8DA4C4",
    prompt: "#5EEAD4",
    directory: "#7DD3FC",
    executable: "#C4B5FD",
    success: "#4ADE80",
    error: "#FB7185",
    warning: "#FCD34D",
    info: "#38BDF8",
    cursor: "#7DD3FC",
    selection: "rgba(125, 211, 252, 0.28)",
  },
  dracula: {
    id: "dracula",
    name: "Dracula",
    appearance: "dark",
    background: "#282A36",
    foreground: "#F8F8F2",
    muted: "#6272A4",
    prompt: "#50FA7B",
    directory: "#8BE9FD",
    executable: "#BD93F9",
    success: "#50FA7B",
    error: "#FF5555",
    warning: "#F1FA8C",
    info: "#8BE9FD",
    cursor: "#F8F8F2",
    selection: "rgba(68, 71, 90, 0.7)",
  },
  nord: {
    id: "nord",
    name: "Nord",
    appearance: "dark",
    background: "#2E3440",
    foreground: "#ECEFF4",
    muted: "#81A1C1",
    prompt: "#A3BE8C",
    directory: "#88C0D0",
    executable: "#B48EAD",
    success: "#A3BE8C",
    error: "#BF616A",
    warning: "#EBCB8B",
    info: "#81A1C1",
    cursor: "#D8DEE9",
    selection: "rgba(136, 192, 208, 0.28)",
  },
  "solarized-dark": {
    id: "solarized-dark",
    name: "Solarized Dark",
    appearance: "dark",
    background: "#002B36",
    foreground: "#93A1A1",
    muted: "#586E75",
    prompt: "#859900",
    directory: "#268BD2",
    executable: "#6C71C4",
    success: "#859900",
    error: "#DC322F",
    warning: "#B58900",
    info: "#2AA198",
    cursor: "#93A1A1",
    selection: "rgba(38, 139, 210, 0.28)",
  },
  "solarized-light": {
    id: "solarized-light",
    name: "Solarized Light",
    appearance: "light",
    background: "#FDF6E3",
    foreground: "#334147",
    muted: "#657B83",
    prompt: "#15803D",
    directory: "#0369A1",
    executable: "#6D28D9",
    success: "#15803D",
    error: "#DC2626",
    warning: "#B45309",
    info: "#0E7490",
    cursor: "#334147",
    selection: "rgba(38, 139, 210, 0.22)",
  },
  matrix: {
    id: "matrix",
    name: "Matrix",
    appearance: "dark",
    background: "#050A06",
    foreground: "#00FF66",
    muted: "#14803C",
    prompt: "#00FF66",
    directory: "#6EE7B7",
    executable: "#34D399",
    success: "#00FF66",
    error: "#FF4D4D",
    warning: "#FACC15",
    info: "#2DD4BF",
    cursor: "#00FF66",
    selection: "rgba(0, 255, 102, 0.24)",
  },
};

export const FONT_FAMILIES = [
  {
    id: "sf-mono",
    label: "SF Mono / Menlo",
    value: '"SF Mono", "SFMono-Regular", "Menlo", "Monaco", "Consolas", monospace',
  },
  {
    id: "jetbrains",
    label: "JetBrains Mono / SF Mono",
    value: '"JetBrains Mono", "SF Mono", "SFMono-Regular", "Menlo", monospace',
  },
  {
    id: "roboto-mono",
    label: "Roboto Mono",
    value: '"Roboto Mono", "SF Mono", "Menlo", monospace',
  },
  {
    id: "menlo",
    label: "Menlo / Monaco",
    value: '"Menlo", "Monaco", "Consolas", monospace',
  },
];

export const PROMPT_STYLES = [
  { id: "zsh-tahoe", label: "macOS zsh (sourav@macbook ~ %)" },
  { id: "git-pill", label: "Developer (~/dir (main) %)" },
  { id: "minimal", label: "Minimal (%)" },
  { id: "classic", label: "Classic (MacBook-Pro:dir sourav$)" },
];

export const DEFAULT_TERMINAL_SETTINGS = {
  themeId: "macos-default",
  opacity: 0.92,
  fontFamily: FONT_FAMILIES[0].value,
  fontSize: 13,
  fontWeight: "400",
  lineHeight: 1.55,
  cursorStyle: "block", // 'block' | 'bar' | 'underline'
  cursorBlink: true,
  customForeground: "",
  customBackground: "",
  customSelection: "",
  restoreSession: true,
  persistentHistory: true,
  defaultCwd: "/Users/sourav",
  promptStyle: "zsh-tahoe",
  autocomplete: true,
  soundEffects: false,
  reducedMotion: false,
};

export const APPROVED_EXTERNAL_URLS = [
  "https://github.com/souravdubey",
  "https://github.com",
  "https://souravdubey.dev",
  "https://www.linkedin.com/in/souravdubey",
  "https://linkedin.com",
  "https://x.com/souravdubey",
];

export function isApprovedUrl(url) {
  if (typeof url !== "string") return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    return APPROVED_EXTERNAL_URLS.some((allowed) => {
      const a = new URL(allowed);
      return parsed.hostname === a.hostname || parsed.hostname.endsWith(`.${a.hostname}`);
    });
  } catch {
    return false;
  }
}

export const SIMULATED_PACKAGES = {
  react: { version: "19.3.1", description: "React library for web and native user interfaces" },
  "react-native": { version: "0.79.0", description: "Build native mobile apps using React" },
  next: { version: "15.3.0", description: "The React Framework for the Web" },
  typescript: { version: "5.8.2", description: "TypeScript is a language for application-scale JavaScript" },
  gsap: { version: "3.15.1", description: "Professional-grade JavaScript animation for the modern web" },
  tailwindcss: { version: "4.3.5", description: "A utility-first CSS framework" },
  ethers: { version: "6.13.5", description: "Complete Ethereum library and wallet implementation" },
  zustand: { version: "5.1.0", description: "Bear necessities for state management in React" },
  hono: { version: "4.7.4", description: "Ultrafast web framework for the Edges" },
  zod: { version: "3.24.2", description: "TypeScript-first schema validation with static type inference" },
};
