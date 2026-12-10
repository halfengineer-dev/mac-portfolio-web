import { locations, socials, techStack } from "../../../constants/index.js";
import {
  EDUCATION_ITEMS,
  EXPERIENCE_ITEMS,
  OWNER_PROFILE,
} from "../../../constants/systemData.js";
import { getCmsRuntimeData } from "../../../store/cmsRuntimeBridge.js";
import { errorLine, infoLine, line, span, successLine } from "../engine/OutputFormatter.js";

function resolvePortfolioContext() {
  const cms = getCmsRuntimeData();
  const profile = cms?.profile;
  const name = profile?.fullName || OWNER_PROFILE.name;
  const role = profile?.professionalTitle || profile?.shortHeadline || OWNER_PROFILE.role;
  const location = profile?.location || OWNER_PROFILE.location;
  const timezone = profile?.timezone || OWNER_PROFILE.timezone;
  const availability = profile?.currentProfessionalStatus || OWNER_PROFILE.availability;
  const email = profile?.showEmailPublic === false ? "" : profile?.email || OWNER_PROFILE.email;
  const phone = profile?.showPhonePublic === false ? "" : profile?.phone || OWNER_PROFILE.phone;
  const website = profile?.website || OWNER_PROFILE.website;
  const intro =
    profile?.shortIntroduction ||
    "Software Engineer at Nature Forever Sciences Pvt. Ltd. building production React.js, React Native, TypeScript, Bun.js, Elysia.js & Web3 products.";
  const projects =
    cms?.finder?.locations?.work?.children?.filter((c) => c.kind === "folder") ||
    locations.work.children;
  const featured = cms?.projects?.find((p) => p.featured) || projects[0];
  const featuredLabel = featured
    ? `${featured.name || featured.title} — ${featured.shortDescription || featured.summary || ""}`
    : `${OWNER_PROFILE.featuredProject.name} — ${OWNER_PROFILE.featuredProject.tagline}`;
  const exps = cms?.experiences?.length ? cms.experiences : EXPERIENCE_ITEMS;
  const edus = cms?.educations?.length ? cms.educations : EDUCATION_ITEMS;
  const stack = cms?.techStack?.length ? cms.techStack : techStack;
  const socs = cms?.socialLinks?.length
    ? cms.socialLinks.map((s) => ({
        text: s.label || s.text || s.platform,
        link: s.url || s.link,
      }))
    : socials;

  return {
    name,
    role,
    location,
    timezone,
    availability,
    email,
    phone,
    website,
    intro,
    featuredLabel,
    projects,
    exps,
    edus,
    stack,
    socs,
    resumeName: cms?.activeResume?.originalFilename || "Sourav_Dubey_Resume.pdf",
  };
}

export function createPortfolioCommands() {
  return [
    {
      name: "about",
      category: "portfolio",
      summary: "Display developer introduction",
      usage: "about [--open]",
      manPage: "ABOUT(1) — Display biography and core focus.",
      handler: ({ args, desktopActions }) => {
        if (args.includes("--open")) {
          desktopActions?.openFinder?.("about", null, "About Me");
        }
        const ctx = resolvePortfolioContext();
        return {
          exitCode: 0,
          lines: [
            line([span("┌──────────────────────────────────────────────────────────────┐", "muted")]),
            line([span("│ ", "muted"), span(ctx.name, "success"), span(` — ${ctx.role}`, "default")]),
            line([span("└──────────────────────────────────────────────────────────────┘", "muted")]),
            line([span("Location:     ", "muted"), span(`${ctx.location} (${ctx.timezone})`)]),
            line([span("Availability: ", "muted"), span(ctx.availability, "info")]),
            line([span("Featured:     ", "muted"), span(ctx.featuredLabel)]),
            line(""),
            line(ctx.intro),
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
      manPage: "SKILLS(1) — Display categorized engineering tech stack.",
      handler: ({ args }) => {
        const ctx = resolvePortfolioContext();
        const filter = args[0]?.toLowerCase();
        const groups = filter
          ? ctx.stack.filter((g) => g.category.toLowerCase().includes(filter))
          : ctx.stack;

        if (groups.length === 0) {
          return { exitCode: 1, lines: [errorLine(`No skill category matching '${args[0]}'`)] };
        }

        const out = [line([span(`Technical Stack — ${ctx.name}`, "info")]), line("")];
        for (const group of groups) {
          out.push(
            line([
              span(`  ✓ ${group.category.padEnd(14, " ")}`, "success"),
              span((group.items || []).join("  ·  ")),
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
      manPage: "EXPERIENCE(1) — Print professional engineering timeline.",
      handler: () => {
        const ctx = resolvePortfolioContext();
        const out = [line([span(`Work Experience — ${ctx.name}`, "info")]), line("")];
        for (const exp of ctx.exps) {
          const title = exp.jobTitle || exp.role;
          const period =
            exp.period ||
            `${exp.startDate || ""}${exp.isCurrent ? " – Present" : exp.endDate ? ` – ${exp.endDate}` : ""}`;
          const bullets = exp.responsibilities || exp.highlights || [];
          const tags = exp.technologies || exp.tags || [];
          out.push(line([span(`${title}`, "success"), span(` @ ${exp.company}`, "info"), span(` (${period})`, "muted")]));
          out.push(line([span(`  ${exp.location}`, "muted")]));
          for (const h of bullets) {
            out.push(line(`  • ${h}`));
          }
          if (tags.length > 0) {
            out.push(line([span(`  Stack: ${tags.join(", ")}`, "muted")]));
          }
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
        const ctx = resolvePortfolioContext();
        const out = [line([span(`Education — ${ctx.name}`, "info")]), line("")];
        for (const edu of ctx.edus) {
          const period = edu.period || [edu.startYear, edu.endYear].filter(Boolean).join(" – ");
          const focus = edu.fieldOfStudy || edu.focus || edu.description || "";
          out.push(line([span(edu.degree, "success"), span(` (${period})`, "muted")]));
          out.push(line([span(`  ${edu.institution}${edu.location ? ` · ${edu.location}` : ""}`, "info")]));
          if (focus) out.push(line(`  Focus: ${focus}`));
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
      examples: ["projects", "projects jikeleza", "projects ek pehal", "projects faceonn"],
      manPage: "PROJECTS(1) — List portfolio projects or inspect details for a specific project.",
      handler: ({ args, desktopActions }) => {
        const ctx = resolvePortfolioContext();
        const openFlag = args.includes("--open");
        const query = args.filter((a) => !a.startsWith("-")).join(" ").toLowerCase();
        const list = ctx.projects;

        if (!query) {
          if (openFlag) desktopActions?.openFinder?.("work", null, "Projects");
          const out = [line([span("Portfolio Projects — ~/Projects", "info")]), line("")];
          for (const proj of list) {
            out.push(line([span(`▸ ${proj.name}`, "dir"), span(`  [${(proj.techStack || []).join(", ")}]`, "muted")]));
            out.push(line(`  ${proj.summary || ""}`));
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

        const txt = (matched.children || []).find((c) => c.fileType === "txt" || c.fileType === "md");
        const urlChild = (matched.children || []).find((c) => c.fileType === "url");
        const descLines =
          txt?.description ||
          (typeof txt?.content === "string" ? txt.content.split("\n").filter(Boolean) : []);
        const out = [
          line([span(matched.name, "success"), span(` — ${(matched.techStack || []).join(" · ")}`, "muted")]),
          line(""),
          line(matched.summary || ""),
          line(""),
          ...descLines.map((d) => line(`• ${d}`)),
        ];
        if (urlChild?.href || urlChild?.internalUrl) {
          const linkHref = urlChild.href || urlChild.internalUrl;
          out.push(line(""));
          out.push(line([span("Repository / Link: ", "muted"), span(linkHref, "info", { href: linkHref })]));
        }
        if (matched.name?.toLowerCase() === "faceonn") {
          out.push(line([span("Demo Email:        ", "muted"), span("demo@gmail.com", "success")]));
          out.push(line([span("Demo Password:     ", "muted"), span("demo@123", "success")]));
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
      manPage: "CONTACT(1) — Display contact info.",
      handler: ({ args, desktopActions }) => {
        if (args.includes("--open")) {
          desktopActions?.openWindow?.("contact");
        }
        const ctx = resolvePortfolioContext();
        return {
          exitCode: 0,
          lines: [
            line([span(`Contact — ${ctx.name}`, "info")]),
            ...(ctx.email ? [line([span("Email:    ", "muted"), span(ctx.email, "success")])] : []),
            ...(ctx.phone ? [line([span("Phone:    ", "muted"), span(ctx.phone, "success")])] : []),
            line([span("Location: ", "muted"), span(ctx.location)]),
            line([span("Website:  ", "muted"), span(ctx.website, "info", { href: ctx.website })]),
            line([span("Status:   ", "muted"), span(ctx.availability)]),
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
        const ctx = resolvePortfolioContext();
        return {
          exitCode: 0,
          lines: [
            successLine(`Opening ${ctx.resumeName} in Preview...`),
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
      handler: () => {
        const ctx = resolvePortfolioContext();
        return {
          exitCode: 0,
          lines: [
            line([span("Social & Developer Profiles", "info")]),
            ...ctx.socs.map((s) =>
              line([span(`  ${s.text.padEnd(12, " ")}`, "success"), span(s.link, "info", { href: s.link })])
            ),
          ],
        };
      },
    },
  ];
}
