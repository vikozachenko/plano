import { NextResponse, type NextRequest } from "next/server";
import { oembedEndpoint, parseMedia } from "@/features/media/parse";

// Reads title/author/thumbnail of a link through the platform's own free oEmbed (server-side to avoid CORS).
// Only fixed, allow-listed endpoints are ever called; the user's URL is passed as a query parameter only.
export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url") ?? "";
  const p = parseMedia(url, "localhost");
  const endpoint = p ? oembedEndpoint(p) : null;
  if (!p || !endpoint) return NextResponse.json({ title: null, author: null, thumbnail: null });
  try {
    const r = await fetch(endpoint, { signal: AbortSignal.timeout(6000), headers: { "user-agent": "Mozilla/5.0 (Plano)" } });
    if (!r.ok) throw new Error(String(r.status));
    const j = (await r.json()) as { title?: string; author_name?: string; thumbnail_url?: string };
    return NextResponse.json({ title: j.title ?? null, author: j.author_name ?? null, thumbnail: j.thumbnail_url ?? null });
  } catch {
    return NextResponse.json({ title: null, author: null, thumbnail: null });
  }
}
