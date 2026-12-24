// Splits the constitution into chunks that follow its own structure:
// one chunk per section, and long sections split between subsections.

export type Chunk = {
  chapter: string | null;
  section: string | null;
  page_start: number;
  page_end: number;
  content: string;
};

type Line = { text: string; page: number };
type Block = {
  chapter: string | null;
  section: string | null;
  heading: string;
  lines: Line[];
};

export const MAX_CHARS = 1500;

const RUNNING_HEADER = /^\d*\s*The Constitution of the Federal Republic of Nigeria Updated with.*$/;
// Margin notes such as "[Section 132(2) is altered by ... Act 2010]".
const AMENDMENT_NOTE = /\[[^[\]]*Alter(?:ation|ed)[^[\]]*\]\.?;?/gi;
const CHAPTER = /^CHAPTER ([IVX]+)$/;
const PART = /^PART ([IVX]+)$/;
const SCHEDULE = /^([A-Z]+) SCHEDULE$/;
const SUBHEADING = /^[A-H] ?[-–] ?[A-Z]/;
const SECTION = /^(\d{1,3})\s?([A-Z])?\.\s*(\D.*)$/;

const titleCase = (word: string) => word[0] + word.slice(1).toLowerCase();

// Remove headers and notes, keeping track of which page each line is on.
// A note can span lines, so it is removed from the whole page at once.
function toLines(pages: string[]): Line[] {
  return pages.flatMap((page, index) =>
    page
      .replace(AMENDMENT_NOTE, "")
      .split("\n")
      .map((text) => ({ text: text.trim(), page: index + 1 }))
      .filter((line) => line.text && !RUNNING_HEADER.test(line.text)),
  );
}

// The book opens with a contents list, so the real text starts at the preamble.
function findBodyStart(lines: Line[]): number {
  const index = lines.findIndex((line) => line.text.startsWith("WE the people"));
  return index === -1 ? 0 : index;
}

function toBlocks(lines: Line[]): Block[] {
  const blocks: Block[] = [];
  let current: Block | null = null;
  let chapter: string | null = null;
  let schedule: string | null = null;
  let lastSection = 0;

  const start = (section: string | null, heading: string) => {
    current = { chapter, section, heading, lines: [] };
    blocks.push(current);
  };

  start(null, "Preamble");

  for (let i = 0; i < lines.length; i++) {
    const { text } = lines[i];
    if (text === "About PLAC") break; // the publisher's page, not the law

    const scheduleMatch = text.match(SCHEDULE);
    if (scheduleMatch) {
      schedule = `${titleCase(scheduleMatch[1])} Schedule`;
      chapter = schedule;
      start(null, schedule);
    } else if (schedule) {
      // Schedules have their own numbering, so they are only split by part.
      const part = text.match(PART);
      if (part) {
        chapter = `${schedule}, Part ${part[1]}`;
        start(null, chapter);
      }
    } else {
      const chapterMatch = text.match(CHAPTER);
      if (chapterMatch) {
        chapter = `Chapter ${chapterMatch[1]}`;
        current = null; // skip the title lines until the next section
        continue;
      }
      if (PART.test(text) || SUBHEADING.test(text) || text === "SCHEDULES") {
        current = null;
        continue;
      }

      const match = text.match(SECTION);
      if (match) {
        const number = Number(match[1]);
        const letter = match[2] ?? "";
        // Only the next number counts, so numbered lists are not mistaken
        // for sections. Inserted sections (254A) reuse the previous number.
        if (number === lastSection + 1 || (letter && number === lastSection)) {
          lastSection = number;
          let title = match[3];
          if (title.endsWith("-")) title = title.slice(0, -1) + (lines[i + 1]?.text ?? "");
          start(`${number}${letter}`, `Section ${number}${letter}. ${title}`);
        }
      }
    }
    (current as Block | null)?.lines.push(lines[i]);
  }

  return blocks.filter((block) => block.lines.length > 0);
}

// Cut a long block into pieces, preferring to cut where a subsection starts.
function splitBlock(lines: Line[]): Line[][] {
  const pieces: Line[][] = [];
  let rest = lines;
  const size = (part: Line[]) => part.reduce((n, l) => n + l.text.length + 1, 0);

  while (size(rest) > MAX_CHARS) {
    let length = 0;
    let fits = 0;
    let subsection = 0;
    while (length + rest[fits].text.length + 1 <= MAX_CHARS) {
      length += rest[fits].text.length + 1;
      fits++;
      if (/^\(\d+\)/.test(rest[fits]?.text ?? "") && length > MAX_CHARS / 3) {
        subsection = fits;
      }
    }
    const cut = subsection || fits || 1;
    pieces.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  if (rest.length) pieces.push(rest);
  return pieces;
}

export function chunkPages(pages: string[]): Chunk[] {
  const lines = toLines(pages);
  return toBlocks(lines.slice(findBodyStart(lines))).flatMap((block) =>
    splitBlock(block.lines).map((piece, index) => {
      const text = piece.map((line) => line.text).join("\n");
      return {
        chapter: block.chapter,
        section: block.section,
        page_start: piece[0].page,
        page_end: piece[piece.length - 1].page,
        // Later pieces repeat the heading, so each chunk makes sense alone.
        content: index === 0 ? text : `${block.heading} (continued)\n${text}`,
      };
    }),
  );
}
