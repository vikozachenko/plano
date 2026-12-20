"use client";

import { useEffect, useState } from "react";
import { DEMO, supabase } from "@/lib/supabase/client";

const BUCKET = "images";
const isDirect = (s: string) => /^(https?:|data:|blob:)/.test(s);
const cache = new Map<string, { url: string; exp: number }>();

/** Keeps photos sharp on 3x phone screens (long side <= 2400 px, JPEG 90%) without uploading 8 MB originals. */
async function shrink(file: File, max = 2400): Promise<File> {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type)) return file; // gif / svg stay untouched
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const isPng = /png/i.test(file.type);
    if (scale === 1 && file.size < 1_500_000 && /jpeg/i.test(file.type)) { bmp.close(); return file; }
    const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) { bmp.close(); return file; }
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close();
    const type = isPng ? "image/png" : "image/jpeg"; // PNG keeps transparency (stickers)
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, type, 0.9));
    if (!blob || blob.size >= file.size && scale === 1) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + (isPng ? ".png" : ".jpg"), { type });
  } catch { return file; }
}

/** Uploads a picture to the private `images` bucket (folder = user id). Returns the storage path. */
export async function uploadImage(original: File, userId: string, folder = "misc"): Promise<string> {
  const file = await shrink(original);
  if (DEMO) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(r.error);
      r.readAsDataURL(file);
    });
  }
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${userId}/${folder}/${crypto.randomUUID()}.${ext || "jpg"}`;
  const { error } = await supabase().storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error(error.message);
  return path;
}

/** Turns a stored value (storage path or direct URL) into something an <img> can show. */
export function useImageUrl(value: string | null | undefined) {
  const [url, setUrl] = useState<string | null>(value && isDirect(value) ? value : null);
  useEffect(() => {
    if (!value) { setUrl(null); return; }
    if (isDirect(value)) { setUrl(value); return; }
    const hit = cache.get(value);
    if (hit && hit.exp > Date.now()) { setUrl(hit.url); return; }
    let alive = true;
    supabase().storage.from(BUCKET).createSignedUrl(value, 3600).then(({ data }) => {
      if (!alive || !data?.signedUrl) return;
      cache.set(value, { url: data.signedUrl, exp: Date.now() + 50 * 60 * 1000 });
      setUrl(data.signedUrl);
    });
    return () => { alive = false; };
  }, [value]);
  return url;
}
