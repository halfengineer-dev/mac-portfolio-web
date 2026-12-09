import { OWNER_PROFILE } from "../../../constants/systemData.js";
import { formatTemperature, formatWindSpeed } from "../../weather/services/unitConversions.js";
import { formatDayName } from "../../weather/services/weatherMapper.js";
import { useWeatherStore } from "../../weather/store/weatherStore.js";
import { infoLine, line, span, textLines } from "../engine/OutputFormatter.js";

const QUOTES = [
  "Simplicity is prerequisite for reliability. — Edsger W. Dijkstra",
  "Make it work, make it right, make it fast. — Kent Beck",
  "Premature optimization is the root of all evil. — Donald Knuth",
  "Programs must be written for people to read, and only incidentally for machines to execute. — Abelson & Sussman",
  "First, solve the problem. Then, write the code. — John Johnson",
];

const FIGLET_LETTERS = {
  A: ["  ███  ", " █   █ ", " █████ ", " █   █ ", " █   █ "],
  B: [" ████  ", " █   █ ", " ████  ", " █   █ ", " ████  "],
  C: ["  ████ ", " █     ", " █     ", " █     ", "  ████ "],
  D: [" ████  ", " █   █ ", " █   █ ", " █   █ ", " ████  "],
  E: [" █████ ", " █     ", " ████  ", " █     ", " █████ "],
  F: [" █████ ", " █     ", " ████  ", " █     ", " █     "],
  G: ["  ████ ", " █     ", " █  ██ ", " █   █ ", "  ████ "],
  H: [" █   █ ", " █   █ ", " █████ ", " █   █ ", " █   █ "],
  I: [" █████ ", "   █   ", "   █   ", "   █   ", " █████ "],
  J: [" █████ ", "    █  ", "    █  ", " █  █  ", "  ██   "],
  K: [" █   █ ", " █  █  ", " ███   ", " █  █  ", " █   █ "],
  L: [" █     ", " █     ", " █     ", " █     ", " █████ "],
  M: [" █   █ ", " ██ ██ ", " █ █ █ ", " █   █ ", " █   █ "],
  N: [" █   █ ", " ██  █ ", " █ █ █ ", " █  ██ ", " █   █ "],
  O: ["  ███  ", " █   █ ", " █   █ ", " █   █ ", "  ███  "],
  P: [" ████  ", " █   █ ", " ████  ", " █     ", " █     "],
  Q: ["  ███  ", " █   █ ", " █   █ ", " █  ██ ", "  ████ "],
  R: [" ████  ", " █   █ ", " ████  ", " █  █  ", " █   █ "],
  S: ["  ████ ", " █     ", "  ███  ", "     █ ", " ████  "],
  T: [" █████ ", "   █   ", "   █   ", "   █   ", "   █   "],
  U: [" █   █ ", " █   █ ", " █   █ ", " █   █ ", "  ███  "],
  V: [" █   █ ", " █   █ ", " █   █ ", "  █ █  ", "   █   "],
  W: [" █   █ ", " █   █ ", " █ █ █ ", " ██ ██ ", " █   █ "],
  X: [" █   █ ", "  █ █  ", "   █   ", "  █ █  ", " █   █ "],
  Y: [" █   █ ", "  █ █  ", "   █   ", "   █   ", "   █   "],
  Z: [" █████ ", "    █  ", "   █   ", "  █    ", " █████ "],
  " ": ["   ", "   ", "   ", "   ", "   "],
};

function renderFiglet(text) {
  const upper = String(text || "SOURAV").toUpperCase().slice(0, 16);
  const rows = ["", "", "", "", ""];
  for (const ch of upper) {
    const glyph = FIGLET_LETTERS[ch] || [" ??? ", " ??? ", " ??? ", " ??? ", " ??? "];
    for (let r = 0; r < 5; r += 1) {
      rows[r] += glyph[r];
    }
  }
  return rows;
}

export function createUtilityCommands() {
  return [
    {
      name: "top",
      category: "utilities",
      summary: "Display simulated running processes (press q to quit)",
      usage: "top",
      handler: () => ({
        exitCode: 0,
        lines: [],
        interactiveApp: { type: "monitor", variant: "top" },
      }),
    },
    {
      name: "htop",
      category: "utilities",
      summary: "Interactive simulated process viewer (press q to quit)",
      usage: "htop",
      handler: () => ({
        exitCode: 0,
        lines: [],
        interactiveApp: { type: "monitor", variant: "htop" },
      }),
    },
    {
      name: "neofetch",
      category: "utilities",
      summary: "Display simulated macOS system & portfolio specs",
      usage: "neofetch",
      handler: ({ env }) => {
        const logo = [
          "                    'c.          ",
          "                 ,xNMM.          ",
          "               .OMMMMo           ",
          "               OMMM0,            ",
          "     .;loddo:' loolloddol;.      ",
          "   cKMMMMMMMMMMNWMMMMMMMMMM0:    ",
          " .KMMMMMMMMMMMMMMMMMMMMMMMWd.    ",
          " XMMMMMMMMMMMMMMMMMMMMMMMX.      ",
          ";MMMMMMMMMMMMMMMMMMMMMMMM:       ",
          ":MMMMMMMMMMMMMMMMMMMMMMMM:       ",
          ".MMMMMMMMMMMMMMMMMMMMMMMMX.      ",
          " kMMMMMMMMMMMMMMMMMMMMMMMMWd.    ",
          " .XMMMMMMMMMMMMMMMMMMMMMMMMMMk   ",
          "  .XMMMMMMMMMMMMMMMMMMMMMMMMK.   ",
          "    kMMMMMMMMMMMMMMMMMMMMMMd     ",
          "     ;KMMMMMMMWXXWMMMMMMMk.      ",
          "       .cooc,.    .,coo:.        ",
        ];

        const info = [
          [span("sourav", "success"), span("@"), span("macbook", "success")],
          [span("-----------------------------", "muted")],
          [span("OS: ", "info"), span("macOS Tahoe 26.5.2 (Simulated)")],
          [span("Host: ", "info"), span(OWNER_PROFILE.portfolioVersion)],
          [span("Kernel: ", "info"), span("Darwin 26.5.2 arm64 (Browser Sandbox)")],
          [span("Shell: ", "info"), span("zsh 5.9 (Simulated)")],
          [span("Terminal: ", "info"), span(env.get("TERM_PROGRAM") || "Apple_Terminal")],
          [span("CPU: ", "info"), span(OWNER_PROFILE.chip)],
          [span("Memory: ", "info"), span(`${OWNER_PROFILE.memory} (Simulated)`)],
          [span("Owner: ", "info"), span(OWNER_PROFILE.name)],
          [span("Role: ", "info"), span("Full Stack · Mobile · Blockchain")],
          [span("Location: ", "info"), span(OWNER_PROFILE.location)],
          [span("Featured: ", "info"), span(OWNER_PROFILE.featuredProject.name)],
          [span("", "default")],
          [
            span("███", "error"),
            span("███", "warning"),
            span("███", "success"),
            span("███", "info"),
            span("███", "dir"),
            span("███", "exec"),
          ],
        ];

        const maxRows = Math.max(logo.length, info.length);
        const out = [];
        for (let i = 0; i < maxRows; i += 1) {
          const left = (logo[i] || "").padEnd(34, " ");
          const right = info[i] || [];
          out.push(line([span(left, "success"), ...right]));
        }
        return { exitCode: 0, lines: out };
      },
    },
    {
      name: "fastfetch",
      category: "utilities",
      summary: "Fast simulated macOS system summary",
      usage: "fastfetch",
      handler: ({ executeCommand }) => executeCommand("neofetch"),
    },
    {
      name: "cowsay",
      category: "utilities",
      summary: "Generate an ASCII cow speaking your message",
      usage: "cowsay [message]",
      handler: ({ args, stdin }) => {
        const msg = (args.length ? args.join(" ") : stdin?.trim()) || "Hello Sourav!";
        const borderTop = " " + "_".repeat(msg.length + 2);
        const borderBot = " " + "-".repeat(msg.length + 2);
        const art = [
          borderTop,
          `< ${msg} >`,
          borderBot,
          "        \\   ^__^",
          "         \\  (oo)\\_______",
          "            (__)\\       )\\/\\",
          "                ||----w |",
          "                ||     ||",
        ];
        return { exitCode: 0, lines: textLines(art.join("\n")) };
      },
    },
    {
      name: "fortune",
      category: "utilities",
      summary: "Display a random software engineering quote",
      usage: "fortune",
      handler: () => {
        const pick = QUOTES[Math.floor(Math.random() * QUOTES.length)];
        return { exitCode: 0, lines: [infoLine(pick)] };
      },
    },
    {
      name: "matrix",
      category: "utilities",
      summary: "Launch Matrix digital rain animation (q or Ctrl+C to exit)",
      usage: "matrix",
      handler: () => ({
        exitCode: 0,
        lines: [],
        interactiveApp: { type: "matrix" },
      }),
    },
    {
      name: "cmatrix",
      category: "utilities",
      summary: "Launch Matrix digital rain animation (q or Ctrl+C to exit)",
      usage: "cmatrix",
      handler: () => ({
        exitCode: 0,
        lines: [],
        interactiveApp: { type: "matrix" },
      }),
    },
    {
      name: "sl",
      category: "utilities",
      summary: "Steam locomotive ASCII animation",
      usage: "sl",
      handler: () => ({
        exitCode: 0,
        lines: [],
        interactiveApp: { type: "sl" },
      }),
    },
    {
      name: "figlet",
      category: "utilities",
      summary: "Generate large ASCII banner text",
      usage: "figlet <text>",
      examples: ["figlet Sourav"],
      handler: ({ args }) => {
        const text = args.join(" ") || "SOURAV";
        const rows = renderFiglet(text);
        return {
          exitCode: 0,
          lines: rows.map((r) => line([span(r, "info")])),
        };
      },
    },
    {
      name: "weather",
      category: "utilities",
      summary: "Display live weather for the active Weather location",
      usage: "weather",
      manPage: "WEATHER(1) — Shows weather from the shared Weather app store for the active location.",
      handler: () => {
        const ws = useWeatherStore.getState();
        const loc = ws.getActiveLocation();
        const data = ws.weatherByLocationId[loc.id];
        if (!data?.current) {
          return {
            exitCode: 0,
            lines: [
              line([span(`Weather — ${loc.name} `, "info"), span("[Fetching live data…]", "warning")]),
              line("Open the Weather app or run 'weather' again in a moment to view live conditions."),
            ],
          };
        }
        const cur = data.current;
        const today = data.daily?.[0];
        const u = ws.units;
        return {
          exitCode: 0,
          lines: [
            line([span(`Weather — ${loc.name}, ${loc.country} `, "info"), span(`[${data.provider}]`, "success")]),
            line(`Condition:  ${cur.condition}`),
            line(
              `Temp:       ${formatTemperature(cur.temperature, u.temperature, { withUnit: true })}${
                today
                  ? ` (H:${formatTemperature(today.maximumTemperature, u.temperature)} / L:${formatTemperature(
                      today.minimumTemperature,
                      u.temperature
                    )})`
                  : ""
              }`
            ),
            line(
              `Humidity:   ${cur.humidity !== undefined ? `${Math.round(cur.humidity)}%` : "—"}   Wind: ${formatWindSpeed(
                cur.windSpeed,
                u.wind
              )}`
            ),
            line([
              span("Forecast:   ", "muted"),
              span(
                (data.daily || [])
                  .slice(0, 5)
                  .map((d, idx) => `${formatDayName(d.date, idx)} ${formatTemperature(d.maximumTemperature, u.temperature)}`)
                  .join("  ·  ")
              ),
            ]),
          ],
        };
      },
    },
  ];
}
