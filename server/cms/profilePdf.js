import crypto from "node:crypto";

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN_X = 48;
const MARGIN_TOP = 50;
const MARGIN_BOTTOM = 52;
const CONTENT_WIDTH = A4_WIDTH - MARGIN_X * 2;

const pdfCache = new Map();

function toPdfAscii(str) {
  return String(str || "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2022/g, "*")
    .replace(/\u00B7/g, "|")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapePdfText(str) {
  return toPdfAscii(str)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

// Approximate character width ratio for Helvetica / Helvetica-Bold
function estimateTextWidth(text, fontSize, bold = false) {
  const factor = bold ? 0.545 : 0.505;
  return toPdfAscii(text).length * fontSize * factor;
}

function wrapText(text, fontSize, maxWidth, bold = false) {
  const clean = toPdfAscii(text);
  if (!clean) return [];
  const words = clean.split(" ");
  const lines = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (estimateTextWidth(candidate, fontSize, bold) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (estimateTextWidth(word, fontSize, bold) > maxWidth) {
        // Break overly long token cleanly
        let chunk = "";
        for (const ch of word) {
          if (estimateTextWidth(chunk + ch, fontSize, bold) > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

class PdfDocBuilder {
  constructor() {
    this.pages = [];
    this.current = null;
    this.newPage();
  }

  newPage() {
    this.current = {
      ops: [],
      links: [],
      y: A4_HEIGHT - MARGIN_TOP,
    };
    this.pages.push(this.current);
  }

  ensureSpace(heightNeeded) {
    if (this.current.y - heightNeeded < MARGIN_BOTTOM) {
      this.newPage();
    }
  }

  drawTextLine(text, x, y, { size = 10, bold = false, color = [0.1, 0.12, 0.16], linkUrl = null } = {}) {
    const clean = escapePdfText(text);
    if (!clean) return;
    const fontKey = bold ? "/F2" : "/F1";
    const [r, g, b] = color;
    this.current.ops.push(
      `BT ${fontKey} ${size.toFixed(2)} Tf ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ${x.toFixed(2)} ${y.toFixed(2)} Td (${clean}) Tj ET`
    );
    if (linkUrl && /^(https?:\/\/|mailto:)/i.test(linkUrl)) {
      const w = Math.max(24, estimateTextWidth(text, size, bold));
      this.current.links.push({
        rect: [x, y - 2, Math.min(A4_WIDTH - MARGIN_X, x + w), y + size + 2],
        uri: linkUrl,
      });
    }
  }

  drawRule(y, color = [0.84, 0.86, 0.9], width = 0.75) {
    const [r, g, b] = color;
    this.current.ops.push(
      `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG ${width.toFixed(2)} w ${MARGIN_X.toFixed(2)} ${y.toFixed(2)} m ${(A4_WIDTH - MARGIN_X).toFixed(2)} ${y.toFixed(2)} l S`
    );
  }

  addParagraph(text, { size = 9.8, lineHeight = 14, bold = false, color = [0.16, 0.18, 0.24], indent = 0, spaceAfter = 5 } = {}) {
    const lines = wrapText(text, size, CONTENT_WIDTH - indent, bold);
    for (const line of lines) {
      this.ensureSpace(lineHeight);
      this.drawTextLine(line, MARGIN_X + indent, this.current.y, { size, bold, color });
      this.current.y -= lineHeight;
    }
    this.current.y -= spaceAfter;
  }

  addBullet(text, { size = 9.5, lineHeight = 13.5, color = [0.18, 0.2, 0.26] } = {}) {
    const lines = wrapText(text, size, CONTENT_WIDTH - 16, false);
    lines.forEach((line, idx) => {
      this.ensureSpace(lineHeight);
      if (idx === 0) {
        this.drawTextLine("-", MARGIN_X + 4, this.current.y, { size, bold: true, color: [0.0, 0.45, 0.9] });
      }
      this.drawTextLine(line, MARGIN_X + 14, this.current.y, { size, color });
      this.current.y -= lineHeight;
    });
    this.current.y -= 2;
  }

  addSectionHeading(title) {
    this.ensureSpace(34);
    this.current.y -= 6;
    this.drawTextLine(title.toUpperCase(), MARGIN_X, this.current.y, {
      size: 10.5,
      bold: true,
      color: [0.0, 0.42, 0.85],
    });
    this.current.y -= 6;
    this.drawRule(this.current.y, [0.85, 0.88, 0.93], 0.8);
    this.current.y -= 13;
  }

  addLinkLine(label, url) {
    if (!url) return;
    this.ensureSpace(14);
    const full = `${label}: ${url}`;
    const lines = wrapText(full, 9.2, CONTENT_WIDTH, false);
    lines.forEach((line, idx) => {
      this.ensureSpace(13);
      this.drawTextLine(line, MARGIN_X, this.current.y, {
        size: 9.2,
        color: [0.0, 0.38, 0.82],
        linkUrl: idx === 0 ? url : null,
      });
      this.current.y -= 13;
    });
  }

  build(footerTitle) {
    const objects = [];
    const addObj = (body) => {
      objects.push(body);
      return objects.length;
    };

    const fontRegularId = addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
    const fontBoldId = addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");
    const pagesPlaceholderIdx = addObj("");
    const pageIds = [];
    const totalPages = this.pages.length;

    for (let i = 0; i < totalPages; i += 1) {
      const page = this.pages[i];
      // Add footer with page numbering
      const footerY = 28;
      const footerLeft = escapePdfText(footerTitle);
      const footerRight = escapePdfText(`Page ${i + 1} of ${totalPages}`);
      page.ops.push(
        `0.870 0.890 0.930 RG 0.60 w ${MARGIN_X.toFixed(2)} ${(footerY + 12).toFixed(2)} m ${(A4_WIDTH - MARGIN_X).toFixed(2)} ${(footerY + 12).toFixed(2)} l S`
      );
      page.ops.push(
        `BT /F1 8.50 Tf 0.450 0.480 0.550 rg ${MARGIN_X.toFixed(2)} ${footerY.toFixed(2)} Td (${footerLeft}) Tj ET`
      );
      const rightWidth = estimateTextWidth(`Page ${i + 1} of ${totalPages}`, 8.5, false);
      page.ops.push(
        `BT /F1 8.50 Tf 0.450 0.480 0.550 rg ${(A4_WIDTH - MARGIN_X - rightWidth).toFixed(2)} ${footerY.toFixed(2)} Td (${footerRight}) Tj ET`
      );

      const streamData = page.ops.join("\n");
      const contentId = addObj(
        `<< /Length ${Buffer.byteLength(streamData, "utf8")} >>\nstream\n${streamData}\nendstream`
      );

      const annotIds = [];
      for (const link of page.links) {
        const uriEsc = toPdfAscii(link.uri).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
        const annotId = addObj(
          `<< /Type /Annot /Subtype /Link /Rect [${link.rect.map((n) => n.toFixed(2)).join(" ")}] /Border [0 0 0] /A << /S /URI /URI (${uriEsc}) >> >>`
        );
        annotIds.push(annotId);
      }

      const annotsPart =
        annotIds.length > 0 ? `/Annots [${annotIds.map((id) => `${id} 0 R`).join(" ")}]` : "";
      const pageId = addObj(
        `<< /Type /Page /Parent ${pagesPlaceholderIdx} 0 R /MediaBox [0 0 ${A4_WIDTH} ${A4_HEIGHT}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R ${annotsPart} >>`
      );
      pageIds.push(pageId);
    }

    objects[pagesPlaceholderIdx - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;
    const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesPlaceholderIdx} 0 R >>`);

    const chunks = ["%PDF-1.4\n"];
    const offsets = [0];
    let byteOffset = Buffer.byteLength(chunks[0], "utf8");

    for (let i = 0; i < objects.length; i += 1) {
      offsets.push(byteOffset);
      const entry = `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
      chunks.push(entry);
      byteOffset += Buffer.byteLength(entry, "utf8");
    }

    const xrefOffset = byteOffset;
    const xrefLines = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`];
    for (let i = 1; i <= objects.length; i += 1) {
      xrefLines.push(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
    }
    chunks.push(xrefLines.join(""));
    chunks.push(
      `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
    );

    return Buffer.from(chunks.join(""), "utf8");
  }
}

export function generateProfessionalProfilePdf(payload) {
  const mode = payload?.mode || "published";
  const version = payload?.publishedVersion || 0;
  const hash = crypto
    .createHash("sha256")
    .update(
      JSON.stringify({
        mode,
        version,
        profile: payload?.profile,
        recruiterMode: payload?.recruiterMode,
        experiences: payload?.experiences,
        educations: payload?.educations,
        skills: payload?.skills,
        projects: payload?.projects,
        socialLinks: payload?.socialLinks,
      })
    )
    .digest("hex")
    .slice(0, 16);

  const cacheKey = `${mode}:${version}:${hash}`;
  if (pdfCache.has(cacheKey)) {
    return pdfCache.get(cacheKey);
  }

  const profile = payload?.profile || {};
  const recruiter = payload?.recruiterMode || {};
  const aboutMeta = payload?.about?.meta || {};
  const doc = new PdfDocBuilder();

  // 1. Header / Hero
  const name = profile.fullName || "Sourav Dubey";
  const headline =
    recruiter.headline ||
    profile.shortHeadline ||
    profile.professionalTitle ||
    "Full Stack Developer | App Developer";

  doc.drawTextLine(name, MARGIN_X, doc.current.y, {
    size: 20,
    bold: true,
    color: [0.06, 0.08, 0.13],
  });
  doc.current.y -= 20;

  const headlineLines = wrapText(headline, 11.2, CONTENT_WIDTH, true);
  for (const line of headlineLines) {
    doc.drawTextLine(line, MARGIN_X, doc.current.y, {
      size: 11.2,
      bold: true,
      color: [0.0, 0.42, 0.85],
    });
    doc.current.y -= 15;
  }

  const metaParts = [
    recruiter.availabilityLabel || profile.currentProfessionalStatus,
    recruiter.showLocation !== false ? profile.location : null,
    Array.isArray(recruiter.preferredEmploymentTypes) && recruiter.preferredEmploymentTypes.length
      ? recruiter.preferredEmploymentTypes.join(" / ")
      : null,
  ].filter(Boolean);
  if (metaParts.length > 0) {
    doc.drawTextLine(metaParts.join("  |  "), MARGIN_X, doc.current.y, {
      size: 9.2,
      color: [0.35, 0.38, 0.46],
    });
    doc.current.y -= 14;
  }

  const contactParts = [];
  if (profile.showEmailPublic !== false && profile.email) {
    contactParts.push({ label: profile.email, url: `mailto:${profile.email}` });
  }
  if (profile.website) {
    contactParts.push({ label: profile.website, url: profile.website });
  }
  const socials = (payload?.socialLinks || []).filter((s) => s.visible !== false);
  for (const s of socials.slice(0, 3)) {
    const u = s.url || s.link;
    if (u) contactParts.push({ label: `${s.platform || s.label}: ${u}`, url: u });
  }
  for (const cp of contactParts) {
    doc.ensureSpace(13);
    doc.drawTextLine(cp.label, MARGIN_X, doc.current.y, {
      size: 9,
      color: [0.0, 0.38, 0.82],
      linkUrl: cp.url,
    });
    doc.current.y -= 13;
  }
  doc.current.y -= 4;

  // 2. Professional Summary
  const summaryText =
    recruiter.summary || aboutMeta.shortIntroduction || profile.shortIntroduction || profile.description;
  if (summaryText) {
    doc.addSectionHeading("Professional Summary");
    doc.addParagraph(summaryText, { spaceAfter: 4 });
    if (recruiter.primaryFocus) {
      doc.addParagraph(`Primary Focus: ${recruiter.primaryFocus}`, { bold: true, size: 9.5, spaceAfter: 3 });
    }
    if (recruiter.yearsOfExperience) {
      doc.addParagraph(`Experience: ${recruiter.yearsOfExperience}`, { size: 9.5, spaceAfter: 3 });
    }
    if (Array.isArray(recruiter.specializations) && recruiter.specializations.length > 0) {
      doc.addParagraph(`Specializations: ${recruiter.specializations.join(" | ")}`, { size: 9.2, spaceAfter: 4 });
    }
  }

  // 3. Technical Skills
  const techStack = payload?.techStack || [];
  if (techStack.length > 0) {
    doc.addSectionHeading("Technical Skills");
    for (const group of techStack) {
      if (!group?.items?.length) continue;
      doc.addParagraph(`${group.category}: ${group.items.join(", ")}`, {
        size: 9.4,
        lineHeight: 13.5,
        spaceAfter: 3,
      });
    }
  }

  // 4. Work Experience
  const hiddenExp = new Set(recruiter.hiddenExperienceIds || []);
  const experiences = (payload?.experiences || []).filter(
    (e) => e.visible !== false && !hiddenExp.has(e.id)
  );
  if (experiences.length > 0) {
    doc.addSectionHeading("Work Experience");
    for (const exp of experiences) {
      const title = exp.jobTitle || exp.role || "";
      const period =
        exp.period ||
        `${exp.startDate || ""}${exp.isCurrent ? " - Present" : exp.endDate ? ` - ${exp.endDate}` : ""}`;
      doc.ensureSpace(28);
      doc.drawTextLine(`${title} - ${exp.company}`, MARGIN_X, doc.current.y, {
        size: 10.5,
        bold: true,
        color: [0.08, 0.1, 0.16],
      });
      if (period) {
        const pw = estimateTextWidth(period, 9, false);
        doc.drawTextLine(period, A4_WIDTH - MARGIN_X - pw, doc.current.y, {
          size: 9,
          color: [0.35, 0.38, 0.45],
        });
      }
      doc.current.y -= 13;
      const metaLine = [exp.employmentType, exp.location].filter(Boolean).join(" | ");
      if (metaLine) {
        doc.drawTextLine(metaLine, MARGIN_X, doc.current.y, {
          size: 8.8,
          color: [0.4, 0.43, 0.5],
        });
        doc.current.y -= 12;
      }
      const bullets = exp.responsibilities || exp.highlights || [];
      if (exp.description && bullets.length === 0) {
        doc.addParagraph(exp.description, { size: 9.4, spaceAfter: 3 });
      }
      for (const b of bullets) {
        doc.addBullet(b);
      }
      const techs = exp.technologies || exp.tags || [];
      if (techs.length > 0) {
        doc.addParagraph(`Technologies: ${techs.join(", ")}`, {
          size: 8.8,
          color: [0.35, 0.38, 0.46],
          spaceAfter: 6,
        });
      } else {
        doc.current.y -= 3;
      }
    }
  }

  // 5. Featured Projects
  const featuredOrder = new Map(
    (recruiter.featuredProjectIds || []).map((id, idx) => [id, idx])
  );
  const projects = (payload?.projects || [])
    .filter((p) => p.visible !== false && p.showInRecruiter !== false)
    .sort((a, b) => {
      const ia = featuredOrder.has(a.id) ? featuredOrder.get(a.id) : 999;
      const ib = featuredOrder.has(b.id) ? featuredOrder.get(b.id) : 999;
      if (ia !== ib) return ia - ib;
      return (a.displayOrder ?? 0) - (b.displayOrder ?? 0);
    });

  if (projects.length > 0) {
    doc.addSectionHeading("Featured Projects");
    for (const proj of projects) {
      doc.ensureSpace(34);
      doc.drawTextLine(`${proj.name || proj.title} (${proj.category || "Project"})`, MARGIN_X, doc.current.y, {
        size: 10.5,
        bold: true,
        color: [0.08, 0.1, 0.16],
      });
      doc.current.y -= 13;
      if (proj.shortDescription || proj.summary) {
        doc.addParagraph(proj.shortDescription || proj.summary, { size: 9.5, spaceAfter: 3 });
      }
      if (proj.contribution) {
        doc.addParagraph(`Contribution: ${proj.contribution}`, { size: 9.2, spaceAfter: 2 });
      }
      if (proj.architectureSummary) {
        doc.addParagraph(`Architecture: ${proj.architectureSummary}`, { size: 9.2, spaceAfter: 2 });
      }
      for (const feat of (proj.keyFeatures || []).slice(0, 3)) {
        doc.addBullet(feat);
      }
      const stack = proj.technologies || proj.techStack || [];
      if (stack.length > 0) {
        doc.addParagraph(`Stack: ${stack.join(", ")}`, {
          size: 8.8,
          color: [0.35, 0.38, 0.46],
          spaceAfter: 2,
        });
      }
      if (proj.liveUrl) doc.addLinkLine("Live", proj.liveUrl);
      if (proj.githubUrl) doc.addLinkLine("Repository", proj.githubUrl);
      doc.current.y -= 5;
    }
  }

  // 6. Education
  const educations = (payload?.educations || []).filter((e) => e.visible !== false);
  if (educations.length > 0) {
    doc.addSectionHeading("Education");
    for (const edu of educations) {
      const period =
        edu.period || [edu.startYear, edu.endYear].filter(Boolean).join(" - ");
      doc.ensureSpace(26);
      doc.drawTextLine(edu.degree, MARGIN_X, doc.current.y, {
        size: 10,
        bold: true,
        color: [0.08, 0.1, 0.16],
      });
      if (period) {
        const pw = estimateTextWidth(period, 9, false);
        doc.drawTextLine(period, A4_WIDTH - MARGIN_X - pw, doc.current.y, {
          size: 9,
          color: [0.35, 0.38, 0.45],
        });
      }
      doc.current.y -= 13;
      const eduMeta = [edu.institution, edu.grade, edu.description || edu.location]
        .filter(Boolean)
        .join(" | ");
      if (eduMeta) {
        doc.addParagraph(eduMeta, { size: 9.2, color: [0.32, 0.35, 0.42], spaceAfter: 4 });
      }
    }
  }

  // 7. Selected Achievements
  const achievements = (recruiter.achievements || []).filter((a) => a.visible !== false);
  if (achievements.length > 0) {
    doc.addSectionHeading("Engineering Highlights");
    for (const ach of achievements) {
      const label = ach.metric ? `${ach.title} (${ach.metric})` : ach.title;
      doc.addBullet(label);
      if (ach.evidenceUrl) {
        doc.addLinkLine("Verification", ach.evidenceUrl);
      }
    }
  }

  // 8. Professional Links
  if (socials.length > 0 || profile.website) {
    doc.addSectionHeading("Professional Links");
    if (profile.website) doc.addLinkLine("Portfolio", profile.website);
    for (const s of socials) {
      doc.addLinkLine(s.platform || s.label || "Profile", s.url || s.link);
    }
  }

  const buffer = doc.build(`${name} — Professional Profile`);
  if (pdfCache.size > 16) pdfCache.clear();
  pdfCache.set(cacheKey, buffer);
  return buffer;
}
