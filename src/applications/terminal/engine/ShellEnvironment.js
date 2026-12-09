export const DEFAULT_ALIASES = {
  ll: "ls -lah",
  la: "ls -A",
  l: "ls -CF",
  cls: "clear",
  c: "clear",
  "..": "cd ..",
  "...": "cd ../..",
  g: "git",
  gs: "git status",
  ga: "git add",
  gc: "git commit",
  gl: "git log --oneline",
};

export const DEFAULT_ENV = {
  HOME: "/Users/sourav",
  USER: "sourav",
  LOGNAME: "sourav",
  HOSTNAME: "macbook",
  SHELL: "/bin/zsh",
  TERM: "xterm-256color",
  TERM_PROGRAM: "Apple_Terminal",
  LANG: "en_US.UTF-8",
  EDITOR: "vim",
  PATH: "/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin",
  PWD: "/Users/sourav",
  OLDPWD: "/Users/sourav",
  ZSH_THEME: "tahoe-clean",
};

export class ShellEnvironment {
  constructor(initialEnv = {}, initialAliases = {}) {
    this.vars = { ...DEFAULT_ENV, ...initialEnv };
    this.aliases = { ...DEFAULT_ALIASES, ...initialAliases };
  }

  get(key) {
    return this.vars[key];
  }

  set(key, value) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
      return false;
    }
    this.vars[key] = String(value);
    return true;
  }

  unset(key) {
    delete this.vars[key];
  }

  allVars() {
    return { ...this.vars };
  }

  getAlias(name) {
    return this.aliases[name];
  }

  setAlias(name, value) {
    if (!name || /\s/.test(name)) return false;
    this.aliases[name] = String(value);
    return true;
  }

  removeAlias(name) {
    if (!(name in this.aliases)) return false;
    delete this.aliases[name];
    return true;
  }

  allAliases() {
    return { ...this.aliases };
  }

  /**
   * Parse a .zshrc / .profile subset (`export KEY=VAL` and `alias k='v'`).
   */
  loadRcContent(content) {
    if (typeof content !== "string") return { applied: 0 };
    let applied = 0;
    const lines = content.split("\n");
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;

      if (line.startsWith("export ")) {
        const rest = line.slice(7).trim();
        const eqIdx = rest.indexOf("=");
        if (eqIdx > 0) {
          const key = rest.slice(0, eqIdx).trim();
          let val = rest.slice(eqIdx + 1).trim();
          val = stripMatchingQuotes(val);
          val = expandVariablesInString(val, this.vars);
          if (this.set(key, val)) applied += 1;
        }
        continue;
      }

      if (line.startsWith("alias ")) {
        const rest = line.slice(6).trim();
        const eqIdx = rest.indexOf("=");
        if (eqIdx > 0) {
          const key = rest.slice(0, eqIdx).trim();
          let val = rest.slice(eqIdx + 1).trim();
          val = stripMatchingQuotes(val);
          if (this.setAlias(key, val)) applied += 1;
        }
      }
    }
    return { applied };
  }

  clone() {
    return new ShellEnvironment(this.vars, this.aliases);
  }
}

function stripMatchingQuotes(val) {
  if (
    (val.startsWith("'") && val.endsWith("'")) ||
    (val.startsWith('"') && val.endsWith('"'))
  ) {
    return val.slice(1, -1);
  }
  return val;
}

export function expandVariablesInString(str, vars = {}) {
  return str.replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)\}|\$([A-Za-z_][A-Za-z0-9_]*|\?)/g, (_, braced, plain) => {
    const key = braced || plain;
    return vars[key] !== undefined ? String(vars[key]) : "";
  });
}
