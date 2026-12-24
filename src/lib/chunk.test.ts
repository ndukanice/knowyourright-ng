import { describe, expect, it } from "vitest";
import { chunkPages, MAX_CHARS } from "./chunk";

const header = "7The Constitution of the Federal Republic of Nigeria Updated with the First, Second, Third, Fourth and Fifth Alterations";

const pages = [
  "ARRANGEMENT OF SECTIONS\nCHAPTER I\n1. Supremacy",
  `${header}\nWE the people of Nigeria:\nCHAPTER I\nGeneral Provisions\nPART I\nThe Republic\n1. Supremacy\n(1) This Constitution is supreme.\n1. a numbered list item\n2. Republic\n(1) Nigeria is one state.`,
  `${header}\n(2) It is a Federation.\n[Section 2 is altered by\n(First Alteration Act) 2010]\nSECOND SCHEDULE\nPART I\n1. Accounts.\nAbout PLAC\nWe are PLAC.`,
];

describe("chunkPages", () => {
  const chunks = chunkPages(pages);
  const all = chunks.map((c) => c.content).join("\n");

  it("makes one chunk per section, with its chapter and pages", () => {
    expect(chunks.find((c) => c.section === "2")).toMatchObject({
      chapter: "Chapter I",
      page_start: 2,
      page_end: 3,
      content: "2. Republic\n(1) Nigeria is one state.\n(2) It is a Federation.",
    });
  });

  it("does not treat a numbered list as a new section", () => {
    expect(chunks.filter((c) => c.section === "1")).toHaveLength(1);
  });

  it("drops the contents list, headers, amendment notes and publisher page", () => {
    expect(all).not.toMatch(/ARRANGEMENT|Updated with|altered|PLAC|General Provisions/);
  });

  it("labels schedules", () => {
    expect(chunks.at(-1)).toMatchObject({ chapter: "Second Schedule, Part I", section: null });
  });

  it("splits long sections between subsections and repeats the heading", () => {
    const subsection = (n: number) => `(${n}) ${"word ".repeat(150).trim()}`;
    const long = chunkPages([`WE the people\n1. Long one\n${[1, 2, 3].map(subsection).join("\n")}`]);
    const parts = long.filter((c) => c.section === "1");
    expect(parts.length).toBeGreaterThan(1);
    expect(parts[1].content).toMatch(/^Section 1\. Long one \(continued\)\n\(/);
    for (const part of parts) expect(part.content.length).toBeLessThanOrEqual(MAX_CHARS + 100);
  });
});
