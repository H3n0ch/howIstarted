/**
 * 16:9 YouTube player in privacy-enhanced mode: youtube-nocookie.com sets no cookies until the visitor
 * presses play. `id` must already be checked with YOUTUBE_ID_RE (it is, on save and by the DB constraint).
 */
export function YouTubeEmbed({ id, title }: { id: string; title: string }) {
  return (
    <div className="relative aspect-video overflow-hidden rounded-3xl bg-purple-900 shadow-sm">
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0`}
        title={title}
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
        className="absolute inset-0 h-full w-full"
      />
    </div>
  );
}
