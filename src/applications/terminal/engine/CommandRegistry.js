export class CommandRegistry {
  constructor() {
    this.commands = new Map();
  }

  register(def) {
    if (!def || !def.name || typeof def.handler !== "function") {
      throw new Error("Invalid command definition");
    }
    this.commands.set(def.name, {
      category: "general",
      summary: "",
      usage: def.name,
      examples: [],
      manPage: null,
      ...def,
    });
  }

  registerMany(defs) {
    for (const def of defs) this.register(def);
  }

  get(name) {
    return this.commands.get(name) || null;
  }

  has(name) {
    return this.commands.has(name);
  }

  list() {
    return [...this.commands.values()].sort((a, b) => a.name.localeCompare(b.name));
  }

  listNames() {
    return [...this.commands.keys()].sort();
  }

  listByCategory(category) {
    return this.list().filter((c) => c.category === category);
  }

  suggest(inputName, limit = 3) {
    const query = String(inputName || "").toLowerCase();
    if (!query) return [];
    const scored = [];
    for (const name of this.commands.keys()) {
      const dist = levenshtein(query, name.toLowerCase());
      const maxAllowed = Math.max(2, Math.floor(name.length / 2));
      if (dist <= maxAllowed || name.startsWith(query) || query.startsWith(name)) {
        scored.push({ name, dist });
      }
    }
    scored.sort((a, b) => a.dist - b.dist || a.name.localeCompare(b.name));
    return scored.slice(0, limit).map((s) => s.name);
  }
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}
