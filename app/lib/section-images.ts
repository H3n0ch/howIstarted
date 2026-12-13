import type { Block } from "./posts";

/**
 * Pictures founders add for one section of their article. `question` is where the form asks for them,
 * `heading` is the article section they appear in (keep in step with ARTICLE_SECTIONS in ai.ts).
 * `ask` is shown at the upload, `ideas` in the tooltip next to the question's picture heading.
 */
export const IMAGE_SECTIONS = [
  {
    key: "idea",
    heading: "Finding the idea",
    question: "q49",
    label: "The idea",
    ask: "The notebook sketch, your old job, the spreadsheet you hated.",
    ideas: ["Your first notes or sketch"],
  },
  {
    key: "build",
    heading: "Building the first version",
    question: "q49",
    label: "The first version",
    ask: "An early screenshot. The uglier, the better: readers love to see how it began.",
    ideas: ["Version one next to today's version", "Your AI chat or code while building"],
  },
  {
    key: "first-customer",
    heading: "Getting the first customer",
    question: "q51",
    label: "The first customer",
    ask: "The post, the message or the moment of the first payment.",
    ideas: ["The post with its likes and comments", "The chat or email with the customer", "The first payment notification"],
  },
  {
    key: "growth",
    heading: "Growing the business",
    question: "q52",
    label: "The way to today",
    ask: "A post that took off, a visitor chart, the product as it looks now.",
    ideas: ["Your revenue or visitor chart", "The post that brought the most customers", "A kind message from a customer"],
  },
  {
    key: "lessons",
    heading: "Lessons learned",
    question: "q65",
    label: "What went wrong",
    ask: "The launch nobody noticed, the version you threw away.",
    ideas: ["A post with zero likes", "An ad that brought nothing", "An old design you dropped"],
  },
  {
    key: "tools",
    heading: "Recommended tools",
    question: "q72",
    label: "Your tools",
    ask: "Your setup, or one of the tools while you work with it.",
    ideas: ["Your desk or laptop", "Your screen with your main tool open"],
  },
] as const;

export type ImageSection = (typeof IMAGE_SECTIONS)[number];
export type ImageSectionKey = ImageSection["key"];

export const IMAGES_PER_SECTION = 3;
export const CAPTION_MAX_LENGTH = 160;

/** As stored in story_answers.section_images. */
export type SectionImage = { section: ImageSectionKey; path: string; caption: string };
/** With its public address, for showing it. */
export type ShownSectionImage = SectionImage & { url: string };

const normal = (heading: string) => heading.trim().toLowerCase();

/** True when the article has the section these pictures belong to. Without it they are not shown. */
export function hasSection(blocks: Block[], key: ImageSectionKey) {
  const heading = normal(IMAGE_SECTIONS.find((s) => s.key === key)!.heading);
  return blocks.some((b) => b.type === "h2" && normal(b.text) === heading);
}

/**
 * Which pictures go below which block (by index). Within a section they are spread evenly, and only where
 * a new paragraph starts or the section ends, so a picture never separates "I posted this:" from its quote.
 */
export function placeSectionImages<T extends SectionImage>(blocks: Block[], images: T[]): Map<number, T[]> {
  const placed = new Map<number, T[]>();
  for (const section of IMAGE_SECTIONS) {
    const own = images.filter((image) => image.section === section.key);
    const start = blocks.findIndex((b) => b.type === "h2" && normal(b.text) === normal(section.heading));
    if (own.length === 0 || start === -1) continue;
    const nextHeading = blocks.findIndex((b, i) => i > start && b.type === "h2");
    const end = nextHeading === -1 ? blocks.length : nextHeading;
    const gaps: number[] = [];
    for (let i = start + 1; i < end; i++) {
      const next = blocks[i + 1];
      if (blocks[i].type !== "h3" && (i + 1 === end || next.type === "p" || next.type === "h3")) gaps.push(i);
    }
    if (gaps.length === 0) gaps.push(start);
    own.forEach((image, n) => {
      const at = gaps[Math.floor((n * gaps.length) / own.length)];
      placed.set(at, [...(placed.get(at) ?? []), image]);
    });
  }
  return placed;
}
