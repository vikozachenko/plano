"use client";

import { useEffect, useState } from "react";
import { DEMO, supabase } from "@/lib/supabase/client";

const BUCKET = "images";
const isDirect = (s: string) => /^(https?:|data:|blob:)/.test(s);
const cache = new Map<string, { url: string; exp: number }>();

const MAX_SIDE = 2000;

/** Shrinks big photos (max 2000px, JPEG) before upload; small files, GIF and SVG are left alone. */
async function shrinkImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || /gif|svg/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 1_500_000) { bmp.close(); return file; }
    const cv = document.createElement("canvas");
    cv.width = Math.round(bmp.width * scale); cv.height = Math.round(bmp.height * scale);
    const ctx = cv.getContext("2d");
    if (!ctx) { bmp.close(); return file; }
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, "image/jpeg", 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch { return file; }
}

/** Uploads a picture to the private `images` bucket (folder = user id). Returns the storage path. */
export async function uploadImage(file: File, userId: string, folder = "misc"): Promise<string> {
  if (DEMO) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(r.error);
      r.readAsDataURL(file);
    });
  }
  file = await shrinkImage(file);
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
