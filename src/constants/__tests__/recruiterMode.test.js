import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import test from "node:test";
import {
  buildDefaultRecruiterModeConfig,
  normalizeRecruiterModeConfig,
} from "../recruiterDefaults.js";
import { generateProfessionalProfilePdf } from "../../../server/cms/profilePdf.js";
import { OWNER_PROFILE, EXPERIENCE_ITEMS, EDUCATION_ITEMS } from "../systemData.js";
import { locations, techStack, socials } from "../index.js";
import { portfolioResources } from "../../applications/safari/config/portfolioResources.js";

test("buildDefaultRecruiterModeConfig avoids fabricated experience years and uses real profile data", () => {
  const cfg = buildDefaultRecruiterModeConfig({
    projects: [{ id: "jikeleza" }, { id: "ek-pehal" }, { id: "faceonn" }],
  });
  assert.equal(cfg.enabled, true);
  assert.equal(cfg.yearsOfExperience, "");
  assert.deepEqual(cfg.featuredProjectIds, ["jikeleza", "ek-pehal", "faceonn"]);
  assert.ok(cfg.sections.length >= 9);
  assert.equal(cfg.sections[0].id, "hero");
  assert.equal(cfg.sections[cfg.sections.length - 1].id, "contact");
});

test("normalizeRecruiterModeConfig merges partial updates and repairs missing sections", () => {
  const merged = normalizeRecruiterModeConfig({
    enabled: false,
    headline: "Staff Full Stack Engineer",
    sections: [{ id: "contact", label: "Reach Out", heading: "Hire Me", enabled: true, order: 0 }],
  });

  assert.equal(merged.enabled, false);
  assert.equal(merged.headline, "Staff Full Stack Engineer");
  assert.equal(merged.sections[0].id, "contact");
  assert.equal(merged.sections[0].label, "Reach Out");
  assert.ok(merged.sections.some((s) => s.id === "hero"));
  assert.ok(merged.sections.some((s) => s.id === "projects"));
});

test("generateProfessionalProfilePdf creates valid A4 PDF with links, page numbers, and CMS data", () => {
  const recruiterMode = buildDefaultRecruiterModeConfig({
    projects: [{ id: "jikeleza" }],
  });
  const payload = {
    mode: "published",
    publishedVersion: 7,
    profile: {
      fullName: OWNER_PROFILE.name,
      shortHeadline: "Full Stack & React Native Engineer",
      location: OWNER_PROFILE.location,
      email: OWNER_PROFILE.email,
      website: OWNER_PROFILE.website,
      showEmailPublic: true,
      currentProfessionalStatus: "Open to Opportunities",
    },
    about: {
      meta: {
        shortIntroduction: "Engineering real-time web, mobile, and Web3 systems.",
      },
    },
    experiences: EXPERIENCE_ITEMS.map((e) => ({
      ...e,
      jobTitle: e.role,
      responsibilities: e.highlights,
      technologies: e.tags,
      visible: true,
    })),
    educations: EDUCATION_ITEMS.map((e) => ({ ...e, fieldOfStudy: e.focus, visible: true })),
    techStack,
    projects: [
      {
        id: "jikeleza",
        name: "Jikeleza",
        category: "Mobile Apps",
        shortDescription: "Real-time ride-hailing mobile platform.",
        contribution: "Full-stack & mobile lead",
        architectureSummary: "WebSocket dispatch with Redis and PostgreSQL.",
        keyFeatures: ["Live GPS tracking", "Dual Rider/Driver workflows"],
        technologies: ["React Native", "TypeScript", "PostgreSQL"],
        githubUrl: OWNER_PROFILE.github,
        visible: true,
        showInRecruiter: true,
      },
    ],
    socialLinks: socials.map((s) => ({
      id: String(s.id),
      platform: s.text,
      label: s.text,
      url: s.link,
      visible: true,
    })),
    recruiterMode,
  };

  const pdf = generateProfessionalProfilePdf(payload);
  assert.ok(Buffer.isBuffer(pdf));
  const text = pdf.toString("utf8");
  assert.equal(text.startsWith("%PDF-1.4\n"), true);
  assert.ok(text.trimEnd().endsWith("%%EOF"));
  assert.ok(text.includes("/MediaBox [0 0 595.28 841.89]"));
  assert.ok(text.includes("/Subtype /Link"));
  assert.ok(text.includes("mailto:"));
  assert.ok(text.includes("Page 1 of"));
  assert.ok(text.includes("Sourav Dubey"));
  assert.ok(text.includes("Jikeleza"));
});

test("default project covers and icons use real project assets instead of project-1.png", () => {
  assert.equal(locations.work.children.length, 3);
  for (const folder of locations.work.children) {
    const slug = folder.name.toLowerCase().replace(/\s+/g, "-");
    const rich = portfolioResources.projects.find((p) => p.id === slug);
    const imgChild = folder.children?.find((c) => c.fileType === "img");
    const cover = rich?.previewImage || imgChild?.imageUrl;
    assert.ok(cover, `Expected cover image for ${folder.name}`);
    assert.notEqual(cover, "/images/project-1.png");
    assert.ok(rich?.favicon && rich.favicon !== "/images/safari.png");
  }
});
