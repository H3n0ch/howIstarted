import Image from "next/image";
import { Fragment } from "react";
import type { Block } from "../lib/posts";
import { placeSectionImages, type ShownSectionImage } from "../lib/section-images";

/** Anchor id for a section heading, shared with the "In this story" list on the story page. */
export function headingId(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/**
 * Below which paragraph the two pictures of the introduction go.
 * Articles that start with a heading introduce the founder in a fixed order (see "The introduction" in ai.ts):
 * who, what (product image), where and how they work (workspace photo), numbers.
 * Older ones open with the workplace, before the first heading, and describe the product below it.
 */
function introImageSpots(blocks: Block[]) {
  const paragraphs = blocks.flatMap((b, i) => (b.type === "p" ? [i] : []));
  if (blocks[0]?.type === "h2") {
    const end = blocks.findIndex((b, i) => i > 0 && b.type === "h2");
    const intro = paragraphs.filter((i) => end === -1 || i < end);
    return { productAt: intro[1] ?? intro[0], workspaceAt: intro[2] ?? intro.at(-1) };
  }
  const firstHeading = blocks.findIndex((b) => b.type === "h2");
  return { workspaceAt: paragraphs[0], productAt: paragraphs.find((i) => i > firstHeading) ?? paragraphs[0] };
}

/**
 * Renders the parsed article body. Text only, so nothing from the DB can inject HTML.
 * Set for long reading: soft text color, 18px type, generous line height, a rule before each question.
 * `workspacePhoto` and `productImage` (public URLs) go into the introduction, see introImageSpots.
 * `images` are the founder's pictures, each shown inside the section it belongs to.
 */
export function ArticleBody({
  blocks,
  founder,
  productName,
  workspacePhoto,
  productImage,
  images = [],
  share,
}: {
  blocks: Block[];
  founder: string;
  productName: string;
  workspacePhoto: string | null;
  productImage: string | null;
  images?: ShownSectionImage[];
  /** Puts the founder's name and share links under the pull quotes. Left out in the admin preview. */
  share?: { url: string };
}) {
  const { workspaceAt, productAt } = introImageSpots(blocks);
  const placed = placeSectionImages(blocks, images);
  function renderBlock(b: Block, i: number) {
    switch (b.type) {
      case "h2":
        return (
          <h2
            key={i}
            id={headingId(b.text)}
            className="mt-8 scroll-mt-24 outline-none border-t border-neutral-200 pt-10 text-[24px] leading-[30px] font-extrabold tracking-tight text-neutral-950 first:mt-0 first:border-t-0 first:pt-0"
          >
            {b.text}
          </h2>
        );
      case "h3":
        return (
          <h3 key={i} className="mt-2 text-xl font-bold leading-snug text-neutral-900">
            {b.text}
          </h3>
        );
      case "quote":
        return (
          <blockquote
            key={i}
            className="whitespace-pre-line rounded-2xl border border-purple-900/10 border-l-4 border-l-purple-600 bg-white px-5 py-4 text-base shadow-sm"
          >
            {b.text}
          </blockquote>
        );
      case "pullquote":
        return <PullQuote key={i} text={b.text} share={share && { ...share, founder }} />;
      case "list":
        return (
          <ul key={i} className="flex list-disc flex-col gap-2 pl-6">
            {b.items.map((item, j) => (
              <li key={j}>{item}</li>
            ))}
          </ul>
        );
      case "steps":
        return (
          <ol key={i} className="flex flex-col gap-3">
            {b.items.map((item, j) => (
              <li key={j} className="flex gap-4 rounded-2xl bg-white p-4 shadow-sm">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple-700 text-base font-extrabold text-lime-300">
                  {j + 1}
                </span>
                <span className="pt-1 text-base">{item}</span>
              </li>
            ))}
          </ol>
        );
      case "stats":
        return (
          <div
            key={i}
            className={`grid divide-y divide-neutral-200 border-y border-neutral-200 sm:divide-x sm:divide-y-0 ${
              b.items.length >= 4
                ? "sm:grid-cols-4"
                : b.items.length === 3
                  ? "sm:grid-cols-3"
                  : b.items.length === 2
                    ? "sm:grid-cols-2"
                    : ""
            }`}
          >
            {b.items.map((s, j) => (
              <div key={j} className="px-4 py-5 text-center">
                <div className={`font-extrabold tracking-tight text-neutral-950 ${b.items.length >= 4 ? "text-3xl" : "text-3xl sm:text-4xl"}`}>{s.value}</div>
                {s.label && <div className="mt-1 text-sm font-semibold text-neutral-600">{s.label}</div>}
              </div>
            ))}
          </div>
        );
      default:
        return (
          <Fragment key={i}>
            <p>{b.text}</p>
            {i === workspaceAt && workspacePhoto && <WorkspacePhoto src={workspacePhoto} founder={founder} />}
            {i === productAt && productImage && <ProductImage src={productImage} productName={productName} />}
          </Fragment>
        );
    }
  }

  return (
    <div className="article-body flex flex-col gap-[16px] text-[18px] leading-[1.75] text-slate-700">
      {blocks.map((b, i) => (
        <Fragment key={i}>
          {renderBlock(b, i)}
          {placed.get(i)?.map((image) => <Figure key={image.path} image={image} />)}
        </Fragment>
      ))}
    </div>
  );
}

function WorkspacePhoto({ src, founder }: { src: string; founder: string }) {
  return (
    <Image
      src={src}
      alt={`Where ${founder} works`}
      // Only reserves the space: h-auto then follows the real photo. Very tall ones are cropped.
      width={1440}
      height={960}
      sizes="(min-width: 768px) 760px, 100vw"
      className="my-2 h-auto max-h-[70vh] w-full rounded-3xl object-cover"
    />
  );
}

function ProductImage({ src, productName }: { src: string; productName: string }) {
  return (
    <div className="my-2 overflow-hidden rounded-3xl border border-line bg-white shadow-[0_8px_30px_rgba(46,8,96,0.06)]">
      <Image
        src={src}
        alt={productName}
        // Usual screenshot size, only reserves the space: h-auto then follows the real image, so nothing is cropped.
        width={2400}
        height={1140}
        sizes="(min-width: 768px) 760px, 100vw"
        className="h-auto max-h-[80vh] w-full object-contain"
      />
    </div>
  );
}

/** A sentence of the founder, set large. The links share it together with the story. */
function PullQuote({ text, share }: { text: string; share?: { url: string; founder: string } }) {
  const link = "font-semibold text-purple-600 hover:underline";
  return (
    <figure className="my-4 rounded-3xl bg-lime-50 px-6 py-6 sm:px-8 sm:py-7">
      <blockquote className="text-[1.45rem] font-bold leading-snug tracking-tight text-balance text-purple-900">“{text}”</blockquote>
      {share && (
        <figcaption className="mt-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 text-sm leading-snug text-neutral-600">
          <span>{share.founder}</span>
          <span className="flex gap-4">
            <a
              href={`https://x.com/intent/post?${new URLSearchParams({ text: `“${text}” ${share.founder}`, url: share.url })}`}
              target="_blank"
              rel="noopener noreferrer"
              className={link}
            >
              Share on X
            </a>
            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url: share.url })}`}
              target="_blank"
              rel="noopener noreferrer"
              className={link}
            >
              LinkedIn
            </a>
          </span>
        </figcaption>
      )}
    </figure>
  );
}

/** One of the founder's pictures. Shown whole: it can be a wide screenshot or a tall phone photo. */
function Figure({ image }: { image: ShownSectionImage }) {
  return (
    <figure className="my-2">
      <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-[0_8px_30px_rgba(46,8,96,0.06)]">
        <Image
          src={image.url}
          alt={image.caption}
          // Only reserves the space: h-auto then follows the real picture.
          width={1440}
          height={900}
          sizes="(min-width: 768px) 760px, 100vw"
          className="h-auto max-h-[70vh] w-full object-contain"
        />
      </div>
      {image.caption && <figcaption className="mt-3 text-center text-sm leading-snug text-neutral-500">{image.caption}</figcaption>}
    </figure>
  );
}
