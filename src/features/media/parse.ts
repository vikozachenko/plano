/** Turns a pasted link into an embeddable player (no API keys: only the platforms' own free embeds). */
export type Platform =
  | "youtube" | "spotify" | "tiktok" | "instagram" | "vimeo" | "soundcloud" | "twitter" | "facebook" | "twitch"
  | "apple" | "deezer" | "dailymotion" | "threads" | "pinterest" | "link";
export type Kind = "video" | "audio" | "social" | "link";

export type Parsed = {
  url: string; platform: Platform; kind: Kind; label: string; emoji: string; color: string;
  src?: string; h?: number; vertical?: boolean; thumb?: string; dockable?: boolean; what?: string;
};

const META: Record<Platform, { label: string; emoji: string; color: string; kind: Kind }> = {
  youtube: { label: "YouTube", emoji: "▶️", color: "#ff3d3d", kind: "video" },
  vimeo: { label: "Vimeo", emoji: "🎞️", color: "#1ab7ea", kind: "video" },
  twitch: { label: "Twitch", emoji: "🎮", color: "#9146ff", kind: "video" },
  dailymotion: { label: "Dailymotion", emoji: "📺", color: "#0a6cff", kind: "video" },
  facebook: { label: "Facebook", emoji: "👍", color: "#1877f2", kind: "video" },
  spotify: { label: "Spotify", emoji: "🎧", color: "#1db954", kind: "audio" },
  soundcloud: { label: "SoundCloud", emoji: "🔊", color: "#ff7700", kind: "audio" },
  apple: { label: "Apple Music", emoji: "🍎", color: "#fa243c", kind: "audio" },
  deezer: { label: "Deezer", emoji: "🎶", color: "#a238ff", kind: "audio" },
  tiktok: { label: "TikTok", emoji: "🎵", color: "#25f4ee", kind: "social" },
  instagram: { label: "Instagram", emoji: "📸", color: "#e1306c", kind: "social" },
  twitter: { label: "X / Twitter", emoji: "🐦", color: "#1d9bf0", kind: "social" },
  threads: { label: "Threads", emoji: "🧵", color: "#555555", kind: "social" },
  pinterest: { label: "Pinterest", emoji: "📌", color: "#e60023", kind: "social" },
  link: { label: "Link", emoji: "🔗", color: "#52a2ff", kind: "link" },
};
export const platformMeta = (p: string) => META[(p as Platform) in META ? (p as Platform) : "link"];
export const DOCKABLE: Platform[] = ["youtube", "spotify", "soundcloud", "apple", "deezer"];

export function normalizeUrl(raw: string): URL | null {
  let s = raw.trim();
  if (!s) return null;
  const sp = s.match(/^spotify:(track|album|playlist|episode|show|artist):([A-Za-z0-9]+)$/);
  if (sp) s = `https://open.spotify.com/${sp[1]}/${sp[2]}`;
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  try { const u = new URL(s); return u.hostname.includes(".") ? u : null; } catch { return null; }
}

export function parseMedia(raw: string, pageHost?: string): Parsed | null {
  const u = normalizeUrl(raw);
  if (!u) return null;
  const host = u.hostname.toLowerCase().replace(/^(www\.|m\.)/, "");
  const path = u.pathname;
  const seg = path.split("/").filter(Boolean);
  const parent = pageHost ?? (typeof window !== "undefined" ? window.location.hostname : "localhost");
  const mk = (platform: Platform, extra: Partial<Parsed> = {}): Parsed => {
    const m = META[platform];
    return { url: u.href, platform, kind: m.kind, label: m.label, emoji: m.emoji, color: m.color, dockable: DOCKABLE.includes(platform) && !!extra.src, ...extra };
  };

  // YouTube
  if (/(^|\.)youtube\.com$/.test(host) || host === "youtu.be" || host === "youtube-nocookie.com") {
    const list = u.searchParams.get("list");
    let id = u.searchParams.get("v");
    let short = false;
    if (host === "youtu.be") id = seg[0] ?? null;
    else if (["shorts", "embed", "live", "v"].includes(seg[0]) && seg[1] && seg[1] !== "videoseries") { id = seg[1]; short = seg[0] === "shorts"; }
    if (id) {
      return mk("youtube", {
        src: `https://www.youtube-nocookie.com/embed/${id}${list ? `?list=${encodeURIComponent(list)}` : ""}`,
        thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, h: short ? 560 : undefined, vertical: short,
        what: list ? "playlist" : short ? "shorts" : "video",
      });
    }
    if (list) return mk("youtube", { src: `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(list)}`, what: "playlist" });
    return mk("link");
  }
  // Spotify
  if (host === "open.spotify.com" || host === "spotify.com") {
    const i = seg.findIndex((x) => ["track", "album", "playlist", "episode", "show", "artist"].includes(x));
    if (i >= 0 && seg[i + 1]) {
      const type = seg[i];
      return mk("spotify", { src: `https://open.spotify.com/embed/${type}/${seg[i + 1]}`, h: type === "track" || type === "episode" ? 152 : 352, what: type });
    }
    return mk("link");
  }
  // SoundCloud
  if (host === "soundcloud.com" && seg.length >= 2) {
    return mk("soundcloud", { src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(u.href)}&color=%23b885ff&show_comments=false&visual=false`, h: seg.includes("sets") ? 320 : 166 });
  }
  // Apple Music
  if (host === "music.apple.com" || host === "embed.music.apple.com") {
    return mk("apple", { src: `https://embed.music.apple.com${path}${u.search}`, h: u.searchParams.get("i") ? 175 : 450 });
  }
  // Deezer
  if (/(^|\.)deezer\.com$/.test(host)) {
    const m = path.match(/\/(track|album|playlist|artist|episode|show)\/(\d+)/);
    if (m) return mk("deezer", { src: `https://widget.deezer.com/widget/auto/${m[1]}/${m[2]}`, h: m[1] === "track" ? 150 : 350 });
    return mk("link");
  }
  // TikTok
  if (host === "tiktok.com" || host.endsWith(".tiktok.com")) {
    const m = path.match(/\/video\/(\d+)/);
    if (m) return mk("tiktok", { src: `https://www.tiktok.com/embed/v2/${m[1]}`, h: 740, vertical: true });
    return mk("tiktok"); // short links (vm.tiktok.com) can't be resolved in the browser: shown as a link card
  }
  // Instagram
  if (host === "instagram.com") {
    const m = path.match(/\/(p|reel|reels|tv)\/([\w-]+)/);
    if (m) return mk("instagram", { src: `https://www.instagram.com/${m[1] === "p" ? "p" : "reel"}/${m[2]}/embed`, h: 720, vertical: m[1] !== "p" });
    return mk("instagram");
  }
  // Vimeo
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const m = path.match(/\/(\d{5,})/);
    if (m) return mk("vimeo", { src: `https://player.vimeo.com/video/${m[1]}` });
    return mk("link");
  }
  // X / Twitter
  if (host === "x.com" || host === "twitter.com") {
    const m = path.match(/\/status\/(\d+)/);
    if (m) return mk("twitter", { src: `https://platform.twitter.com/embed/Tweet.html?id=${m[1]}&dnt=true`, h: 540 });
    return mk("twitter");
  }
  // Threads
  if (host === "threads.net" || host === "threads.com") {
    const m = path.match(/^\/(@[\w.]+)\/post\/([\w-]+)/);
    if (m) return mk("threads", { src: `https://www.${host}/${m[1]}/post/${m[2]}/embed`, h: 600 });
    return mk("threads");
  }
  // Facebook
  if (host === "facebook.com" || host === "fb.watch" || host === "fb.com") {
    if (host === "fb.watch" || /\/(videos?|reel|watch)/.test(path)) {
      return mk("facebook", { src: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(u.href)}&show_text=false`, h: 400 });
    }
    return mk("facebook");
  }
  // Twitch
  if (host === "twitch.tv" || host === "clips.twitch.tv") {
    const vid = path.match(/\/videos\/(\d+)/);
    const clip = host === "clips.twitch.tv" ? seg[0] : path.match(/\/clip\/([\w-]+)/)?.[1];
    if (vid) return mk("twitch", { src: `https://player.twitch.tv/?video=v${vid[1]}&parent=${parent}&autoplay=false` });
    if (clip) return mk("twitch", { src: `https://clips.twitch.tv/embed?clip=${clip}&parent=${parent}&autoplay=false` });
    if (seg[0]) return mk("twitch", { src: `https://player.twitch.tv/?channel=${seg[0]}&parent=${parent}&autoplay=false` });
    return mk("link");
  }
  // Dailymotion
  if (host === "dailymotion.com" || host === "dai.ly") {
    const id = host === "dai.ly" ? seg[0] : path.match(/\/video\/([\w]+)/)?.[1];
    if (id) return mk("dailymotion", { src: `https://www.dailymotion.com/embed/video/${id}` });
    return mk("link");
  }
  // Pinterest
  if (/(^|\.)pinterest\.[a-z.]+$/.test(host)) {
    const m = path.match(/\/pin\/(\d+)/);
    if (m) return mk("pinterest", { src: `https://assets.pinterest.com/ext/embed.html?id=${m[1]}`, h: 520, vertical: true });
    return mk("pinterest");
  }
  return mk("link", { label: host });
}

/** oEmbed endpoint (free, no key) used only on the server to read title/author/thumbnail. */
export function oembedEndpoint(p: Parsed): string | null {
  const q = encodeURIComponent(p.url);
  switch (p.platform) {
    case "youtube": return `https://www.youtube.com/oembed?format=json&url=${q}`;
    case "spotify": return `https://open.spotify.com/oembed?url=${q}`;
    case "vimeo": return `https://vimeo.com/api/oembed.json?url=${q}`;
    case "soundcloud": return `https://soundcloud.com/oembed?format=json&url=${q}`;
    case "tiktok": return `https://www.tiktok.com/oembed?url=${q}`;
    case "dailymotion": return `https://www.dailymotion.com/services/oembed?format=json&url=${q}`;
    case "twitter": return `https://publish.twitter.com/oembed?url=${q}`;
    default: return null;
  }
}
