import { site } from "./site";

/** X counts every link as 23 characters, whatever its length. */
const X_MAX = 280;
const X_LINK = 23;

function shorten(text: string, max: number) {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

/** The post for X. A long title is cut, so it always fits. */
function xPost(title: string, url: string) {
  const intro = "📌 I got pinned! My story is live.";
  const room = X_MAX - X_LINK - intro.length - 4; // the two blank lines
  return `${intro}\n\n${shorten(title, room)}\n\n${url}`;
}

/**
 * The message to a founder whose story is live, to paste into an email: the link, a post for X and one for
 * LinkedIn, and the badge. Built only from what is public on the story. The badge is optional and never a
 * condition for a story: a link in return for a link counts as link exchange for Google.
 */
export function founderMessage({ founder, productName, title, slug }: { founder: string; productName: string; title: string; slug: string }) {
  const url = `${site.publicUrl}/stories/${slug}`;
  return `Hi ${founder.trim().split(/\s+/)[0]},

your ${productName} story is live on ${site.name}:
${url}

It would be great if you shared it once. Here are two posts you can copy, change them however you like.

For X:
---
${xPost(title, url)}
---

For LinkedIn:
---
My story is live on ${site.name}.

I talked about how ${productName} started and how the first paying customer came.

If you're thinking about starting something yourself, this one is for you:
${url}
---

If you like, there is also a badge for your website. It's completely optional:

<a href="${url}"><img src="${site.publicUrl}/badge.svg" alt="Featured on ${site.name}" width="200" height="56"></a>

Thank you for sharing your story!

${site.host}
${site.name}`;
}
