import { redirect } from "next/navigation";
import { getPublishedPosts } from "../../lib/posts";

/** "Random story" in the side navigation: any published story, but not the one the reader comes from. */
export async function GET(request: Request) {
  const from = request.headers.get("referer") ?? "";
  const posts = await getPublishedPosts();
  const others = posts.filter((p) => !from.endsWith(`/stories/${p.slug}`));
  const pick = others[Math.floor(Math.random() * others.length)];
  redirect(pick ? `/stories/${pick.slug}` : "/stories");
}
