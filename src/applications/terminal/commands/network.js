import { isApprovedUrl } from "../config/terminal.config.js";
import { OWNER_PROFILE } from "../../../constants/systemData.js";
import { errorLine, infoLine, line, span, successLine, warningLine } from "../engine/OutputFormatter.js";

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error("Aborted"));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new Error("Aborted"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export function createNetworkCommands() {
  return [
    {
      name: "curl",
      category: "network",
      summary: "Simulated HTTP inspection for approved portfolio endpoints",
      usage: "curl [-I] <url>",
      manPage: "CURL(1) — Safe simulated HTTP client restricted to approved portfolio URLs (no unrestricted network access).",
      handler: ({ args }) => {
        const headOnly = args.includes("-I") || args.includes("--head");
        const url = args.find((a) => !a.startsWith("-"));
        if (!url) return { exitCode: 1, lines: [errorLine("curl: try 'curl https://sourav.frpc.tech'")] };
        if (!isApprovedUrl(url)) {
          return {
            exitCode: 1,
            lines: [
              errorLine(`curl: blocked by portfolio sandbox URL policy: ${url}`),
              infoLine("Approved targets: sourav.frpc.tech, github.com/Souravgne, linkedin.com/in/sourav-dubey00, leetcode.com/u/Half-Engineer"),
            ],
          };
        }

        if (headOnly) {
          return {
            exitCode: 0,
            lines: [
              line([span("HTTP/2 200 ", "success"), span("(simulated response)")]),
              line("content-type: text/html; charset=utf-8"),
              line(`x-portfolio-owner: ${OWNER_PROFILE.name}`),
            ],
          };
        }

        return {
          exitCode: 0,
          lines: [
            line([span(`Simulated response from ${url}:`, "info")]),
            line(
              JSON.stringify(
                {
                  name: OWNER_PROFILE.name,
                  role: OWNER_PROFILE.role,
                  location: OWNER_PROFILE.location,
                  featuredProject: OWNER_PROFILE.featuredProject.name,
                  status: OWNER_PROFILE.availability,
                },
                null,
                2
              )
            ),
          ],
        };
      },
    },
    {
      name: "wget",
      category: "network",
      summary: "Simulated safe file download check",
      usage: "wget <approved-url>",
      handler: ({ args }) => {
        const url = args.find((a) => !a.startsWith("-"));
        if (!url) return { exitCode: 1, lines: [errorLine("wget: missing URL")] };
        if (!isApprovedUrl(url)) {
          return {
            exitCode: 1,
            lines: [errorLine(`wget: blocked by sandbox URL policy: ${url}`)],
          };
        }
        return {
          exitCode: 0,
          lines: [
            infoLine(`--  ${url} (simulated)`),
            successLine("200 OK — Approved portfolio target verified (no external payload written)."),
          ],
        };
      },
    },
    {
      name: "ping",
      category: "network",
      summary: "Simulate ICMP echo packets to approved hosts",
      usage: "ping [-c count] <host>",
      handler: async ({ args, emitLine, signal }) => {
        let count = 4;
        let host = null;
        for (let i = 0; i < args.length; i += 1) {
          if (args[i] === "-c" && args[i + 1]) {
            count = Math.max(1, Math.min(8, Number(args[i + 1]) || 4));
            i += 1;
          } else if (!args[i].startsWith("-")) {
            host = args[i];
          }
        }
        if (!host) return { exitCode: 1, lines: [errorLine("usage: ping [-c count] host")] };
        const allowedHosts = ["localhost", "127.0.0.1", "macbook.local", "sourav.frpc.tech", "faceonn.com", "github.com", "leetcode.com"];
        if (!allowedHosts.includes(host.toLowerCase())) {
          return {
            exitCode: 1,
            lines: [errorLine(`ping: host '${host}' not in approved simulator targets (${allowedHosts.join(", ")})`)],
          };
        }

        emitLine?.(line(`PING ${host} (127.0.0.1): 56 data bytes (simulated)`));
        for (let seq = 0; seq < count; seq += 1) {
          await sleep(240, signal);
          const ms = (11.2 + seq * 0.4).toFixed(3);
          emitLine?.(line(`64 bytes from 127.0.0.1: icmp_seq=${seq} ttl=64 time=${ms} ms`));
        }
        return {
          exitCode: 0,
          lines: [
            line(`--- ${host} ping statistics ---`),
            line(`${count} packets transmitted, ${count} packets received, 0.0% packet loss`),
          ],
        };
      },
    },
    {
      name: "ssh",
      category: "network",
      summary: "Connect to Sourav's simulated Portfolio Workstation",
      usage: "ssh sourav@portfolio",
      examples: ["ssh sourav@portfolio"],
      manPage: "SSH(1) — Simulated SSH session into Sourav's Portfolio Workstation environment (no real SSH connections).",
      handler: ({ args }) => {
        const target = args[0] || "";
        if (target === "sourav@portfolio" || target === "portfolio") {
          return {
            exitCode: 0,
            lines: [],
            interactiveApp: {
              type: "ssh",
              host: "sourav@portfolio",
            },
          };
        }
        return {
          exitCode: 1,
          lines: [
            warningLine(`ssh: real remote SSH connections are disabled in browser sandbox.`),
            infoLine(`Try \`ssh sourav@portfolio\` to enter Sourav's interactive Portfolio Workstation!`),
          ],
        };
      },
    },
    {
      name: "open",
      category: "network",
      summary: "Open virtual files, folders, apps, or approved URLs in the macOS desktop",
      usage: "open [-a AppName] <target>",
      examples: [
        "open Resume.pdf",
        "open Projects/Jikeleza",
        "open Contact",
        "open -a Safari",
        "open .",
      ],
      manPage: `OPEN(1) — Open files, directories, and applications in the macOS Tahoe desktop.

EXAMPLES
  open Resume.pdf          Open Resume Preview window
  open Projects/Jikeleza   Open Jikeleza folder in Finder
  open Contact             Open Contacts app
  open About Me            Open About Me in Finder
  open -a Safari           Launch Safari
  open .                   Open current directory in Finder
  open https://github.com  Open approved external URL`,
      handler: ({ args, getCwd, env, vfs, desktopActions }) => {
        if (args.length === 0) {
          return { exitCode: 1, lines: [errorLine("usage: open [-a application] file | url")] };
        }

        if (args[0] === "-a" && args[1]) {
          const appName = args.slice(1).join(" ").toLowerCase();
          const map = {
            safari: "safari",
            finder: "finder",
            terminal: "terminal",
            photos: "photos",
            gallery: "photos",
            contact: "contact",
            contacts: "contact",
            resume: "resume",
            preview: "resume",
            settings: "systemSettings",
            "system settings": "systemSettings",
            appstore: "appStore",
            "app store": "appStore",
            faceonn: "faceonn",
          };
          const winId = map[appName];
          if (!winId) {
            return { exitCode: 1, lines: [errorLine(`Unable to find application named '${args.slice(1).join(" ")}'`)] };
          }
          desktopActions?.openWindow?.(winId);
          return { exitCode: 0, lines: [successLine(`Opened ${args.slice(1).join(" ")}`)] };
        }

        const rawTarget = args.join(" ");
        if (/^(?:portfolio|safari):\/\//i.test(rawTarget)) {
          desktopActions?.openWindow?.("safari", { url: rawTarget, newTab: true });
          return { exitCode: 0, lines: [successLine(`Opening ${rawTarget} in Safari...`)] };
        }
        if (/^https?:\/\//i.test(rawTarget)) {
          if (!isApprovedUrl(rawTarget)) {
            return {
              exitCode: 1,
              lines: [errorLine(`open: URL blocked by portfolio security policy: ${rawTarget}`)],
            };
          }
          if (/^https?:\/\/(?:www\.)?faceonn\.com(?:[/?#]|$)/i.test(rawTarget)) {
            desktopActions?.openWindow?.("safari", { url: rawTarget, newTab: true });
            return { exitCode: 0, lines: [successLine(`Opening ${rawTarget} in Safari...`)] };
          }
          if (typeof window !== "undefined") {
            window.open(rawTarget, "_blank", "noopener,noreferrer");
          }
          return { exitCode: 0, lines: [successLine(`Opening ${rawTarget} in new browser tab...`)] };
        }

        const lower = rawTarget.toLowerCase();
        if (lower === "contact" || lower === "contacts") {
          desktopActions?.openWindow?.("contact");
          return { exitCode: 0, lines: [successLine("Opening Contacts...")] };
        }
        if (lower === "resume" || lower === "resume.pdf" || lower === "sourav_dubey_resume.pdf") {
          desktopActions?.openWindow?.("resume");
          return { exitCode: 0, lines: [successLine("Opening Sourav_Dubey_Resume.pdf...")] };
        }
        if (lower === "about me" || lower === "about") {
          desktopActions?.openFinder?.("about", null, "About Me");
          return { exitCode: 0, lines: [successLine("Opening About Me in Finder...")] };
        }

        const home = env.get("HOME") || "/Users/sourav";
        const abs = vfs.normalizePath(rawTarget, getCwd(), home);
        let node = vfs.getNode(abs);
        if (!node && !rawTarget.includes("/")) {
          // Also check ~/Desktop/<target> for convenience (e.g. `open Resume.pdf`)
          const desktopAbs = vfs.normalizePath(`${home}/Desktop/${rawTarget}`, "/");
          node = vfs.getNode(desktopAbs);
        }

        if (!node) {
          return { exitCode: 1, lines: [errorLine(`The file ${rawTarget} does not exist.`)] };
        }

        if (node.meta?.windowAction === "resume") {
          desktopActions?.openWindow?.("resume");
          return { exitCode: 0, lines: [successLine(`Opening ${node.name}...`)] };
        }
        if (node.meta?.windowAction === "contact") {
          desktopActions?.openWindow?.("contact");
          return { exitCode: 0, lines: [successLine("Opening Contact...")] };
        }
        if (node.meta?.windowAction === "txtfile") {
          desktopActions?.openWindow?.("txtfile", node.meta.payload);
          return { exitCode: 0, lines: [successLine(`Opening ${node.name} in TextEdit...`)] };
        }
        if (node.meta?.windowAction === "imgfile") {
          desktopActions?.openWindow?.("imgfile", node.meta.payload);
          return { exitCode: 0, lines: [successLine(`Opening ${node.name} in Preview...`)] };
        }
        if (node.meta?.href && isApprovedUrl(node.meta.href)) {
          if (/^https?:\/\/(?:www\.)?faceonn\.com(?:[/?#]|$)/i.test(node.meta.href)) {
            desktopActions?.openWindow?.("safari", { url: node.meta.href, newTab: true });
            return { exitCode: 0, lines: [successLine(`Opening ${node.meta.href} in Safari...`)] };
          }
          if (typeof window !== "undefined") {
            window.open(node.meta.href, "_blank", "noopener,noreferrer");
          }
          return { exitCode: 0, lines: [successLine(`Opening ${node.meta.href}...`)] };
        }
        if (node.type === "dir") {
          const loc = node.meta?.finderLocation || "work";
          const folderId = node.meta?.finderFolderId ?? null;
          desktopActions?.openFinder?.(loc, folderId, node.name);
          return { exitCode: 0, lines: [successLine(`Opening ${node.name} in Finder...`)] };
        }

        // Open generic VFS text file in TextEdit window
        desktopActions?.openWindow?.("txtfile", {
          name: node.name,
          subtitle: abs,
          description: (node.content || "").split("\n"),
        });
        return { exitCode: 0, lines: [successLine(`Opening ${node.name} in TextEdit...`)] };
      },
    },
  ];
}
