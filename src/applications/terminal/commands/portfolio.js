import { locations, socials, techStack } from "../../../constants/index.js";
import {
  EDUCATION_ITEMS,
  EXPERIENCE_ITEMS,
  OWNER_PROFILE,
} from "../../../constants/systemData.js";
import { errorLine, infoLine, line, span, successLine } from "../engine/OutputFormatter.js";

export function createPortfolioCommands() {
  return [
    {
      name: "about",
      category: "portfolio",
      summary: "Display Sourav Dubey's developer introduction",
      usage: "about [--open]",
      manPage: "ABOUT(1) — Display biography and core focus for Sourav Dubey.",
      handler: ({ args, desktopActions }) => {
        if (args.includes("--open")) {
          desktopActions?.openFinder?.("about", null, "About Me");
        }
        return {
          exitCode: 0,
          lines: [
            line([span("┌──────────────────────────────────────────────────────────────┐", "muted")]),
            line([span("│ ", "muted"), span(OWNER_PROFILE.name, "success"), span(` — ${OWNER_PROFILE.role}`, "default")]),
            line([span("└──────────────────────────────────────────────────────────────┘", "muted")]),
            line([span("Location:     ", "muted"), span(`${OWNER_PROFILE.location} (${OWNER_PROFILE.timezone})`)]),
            line([span("Availability: ", "muted"), span(OWNER_PROFILE.availability, "info")]),
            line([span("Featured:     ", "muted"), span(`${OWNER_PROFILE.featuredProject.name} — ${OWNER_PROFILE.featuredProject.tagline}`)]),
            line(""),
            line("I specialize in React, Next.js, TypeScript, React Native (Expo), Node.js,"),
            line("and EVM smart contracts — building products that feel fast, cohesive, and intentional."),
            line(""),
            line([
              span("Try: ", "muted"),
              span("projects", "success"),
              span(" · ", "muted"),
              span("skills", "success"),
              span(" · ", "muted"),
              span("experience", "success"),
              span(" · ", "muted"),
              span("open About Me", "info"),
            ]),
          ],
        };
      },
    },
    {
      name: "skills",
      category: "portfolio",
      summary: "Display categorized technical skills",
      usage: "skills [category]",
      manPage: "SKILLS(1) — Display Sourav Dubey's categorized engineering tech stack.",
      handler: ({ args }) => {
        const filter = args[0]?.toLowerCase();
        const groups = filter
          ? techStack.filter((g) => g.category.toLowerCase().includes(filter))
          : techStack;

        if (groups.length === 0) {
          return { exitCode: 1, lines: [errorLine(`No skill category matching '${args[0]}'`)] };
        }

        const out = [line([span("Technical Stack — Sourav Dubey", "info")]), line("")];
        for (const group of groups) {
          out.push(
            line([
              span(`  ✓ ${group.category.padEnd(14, " ")}`, "success"),
              span(group.items.join("  ·  ")),
            ])
          );
        }
        return { exitCode: 0, lines: out };
      },
    },
    {
      name: "experience",
      category: "portfolio",
      summary: "Display work experience timeline",
      usage: "experience",
      manPage: "EXPERIENCE(1) — Print Sourav Dubey's professional engineering timeline.",
      handler: () => {
        const out = [line([span("Work Experience — Sourav Dubey", "info")]), line("")];
        for (const exp of EXPERIENCE_ITEMS) {
          out.push(line([span(`${exp.role}`, "success"), span(` @ ${exp.company}`, "info"), span(` (${exp.period})`, "muted")]));
          out.push(line([span(`  ${exp.location}`, "muted")]));
          for (const h of exp.highlights) {
            out.push(line(`  • ${h}`));
          }
          out.push(line([span(`  Stack: ${exp.tags.join(", ")}`, "muted")]));
          out.push(line(""));
        }
        return { exitCode: 0, lines: out };
      },
    },
    {
      name: "education",
      category: "portfolio",
      summary: "Display education and specializations",
      usage: "education",
      manPage: "EDUCATION(1) — Print academic background and certifications.",
      handler: () => {
        const out = [line([span("Education — Sourav Dubey", "info")]), line("")];
        for (const edu of EDUCATION_ITEMS) {
          out.push(line([span(edu.degree, "success"), span(` (${edu.period})`, "muted")]));
          out.push(line([span(`  ${edu.institution} · ${edu.location}`, "info")]));
          out.push(line(`  Focus: ${edu.focus}`));
          out.push(line(""));
        }
        return { exitCode: 0, lines: out };
      },
    },
    {
      name: "projects",
      category: "portfolio",
      summary: "Explore portfolio projects (or inspect a specific project)",
      usage: "projects [name] [--open]",
      examples: ["projects", "projects jikeleza", "projects chainvault"],
      manPage: "PROJECTS(1) — List portfolio projects or inspect details for a specific project.",
      handler: ({ args, desktopActions }) => {
        const openFlag = args.includes("--open");
        const query = args.filter((a) => !a.startsWith("-")).join(" ").toLowerCase();
        const list = locations.work.children;

        if (!query) {
          if (openFlag) desktopActions?.openFinder?.("work", null, "Projects");
          const out = [line([span("Portfolio Projects — ~/Projects", "info")]), line("")];
          for (const proj of list) {
            out.push(line([span(`▸ ${proj.name}`, "dir"), span(`  [${(proj.techStack || []).join(", ")}]`, "muted")]));
            out.push(line(`  ${proj.summary}`));
            out.push(line(""));
          }
          out.push(infoLine("Run `projects <name>` for details, or `open Projects/<name>` to launch Finder."));
          return { exitCode: 0, lines: out };
        }

        const matched = list.find((p) => p.name.toLowerCase().includes(query));
        if (!matched) {
          return {
            exitCode: 1,
            lines: [
              errorLine(`Project '${query}' not found.`),
              infoLine(`Available projects: ${list.map((p) => p.name).join(", ")}`),
            ],
          };
        }

        if (openFlag) {
          desktopActions?.openFinder?.("work", matched.id, matched.name);
        }

        const txt = matched.children.find((c) => c.fileType === "txt");
        const urlChild = matched.children.find((c) => c.fileType === "url");
        const out = [
          line([span(matched.name, "success"), span(` — ${(matched.techStack || []).join(" · ")}`, "muted")]),
          line(""),
          line(matched.summary || ""),
          line(""),
          ...(txt?.description || []).map((d) => line(`• ${d}`)),
        ];
        if (urlChild?.href) {
          out.push(line(""));
          out.push(line([span("Repository / Link: ", "muted"), span(urlChild.href, "info", { href: urlChild.href })]));
        }
        out.push(line([span(`\nTip: Run \`open Projects/${matched.name}\` to open in Finder.`, "muted")]));
        return { exitCode: 0, lines: out };
      },
    },
    {
      name: "contact",
      category: "portfolio",
      summary: "Show contact details and open Contacts window with --open",
      usage: "contact [--open]",
      manPage: "CONTACT(1) — Display contact info for Sourav Dubey.",
      handler: ({ args, desktopActions }) => {
        if (args.includes("--open")) {
          desktopActions?.openWindow?.("contact");
        }
        return {
          exitCode: 0,
          lines: [
            line([span("Contact — Sourav Dubey", "info")]),
            line([span("Email:    ", "muted"), span(OWNER_PROFILE.email, "success")]),
            line([span("Location: ", "muted"), span(OWNER_PROFILE.location)]),
            line([span("Website:  ", "muted"), span(OWNER_PROFILE.website, "info", { href: OWNER_PROFILE.website })]),
            line([span("Status:   ", "muted"), span(OWNER_PROFILE.availability)]),
            line([span("\nRun `open Contact` to open the Contacts card.", "muted")]),
          ],
        };
      },
    },
    {
      name: "resume",
      category: "portfolio",
      summary: "Open the Resume Preview window and show resume summary",
      usage: "resume",
      manPage: "RESUME(1) — Launch the Resume PDF viewer window.",
      handler: ({ desktopActions }) => {
        desktopActions?.openWindow?.("resume");
        return {
          exitCode: 0,
          lines: [
            successLine("Opening Sourav_Dubey_Resume.pdf in Preview..."),
            line([span(`Also readable in terminal via \`cat ~/Documents/resume.txt\``, "muted")]),
          ],
        };
      },
    },
    {
      name: "socials",
      category: "portfolio",
      summary: "Display professional social links",
      usage: "socials",
      manPage: "SOCIALS(1) — Display GitHub, Portfolio, X, and LinkedIn URLs.",
      handler: () => ({
        exitCode: 0,
        lines: [
          line([span("Social & Developer Profiles", "info")]),
          ...socials.map((s) =>
            line([span(`  ${s.text.padEnd(12, " ")}`, "success"), span(s.link, "info", { href: s.link })])
          ),
        ],
      }),
    },
  ];
}
