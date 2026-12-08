import { createHash } from "node:crypto";
import { normalizeCompanyName, normalizeTitle } from "./normalize";

/** Deterministic exact-duplicate key: company + normalized title + city/state (or remote). */
export function dedupKey(company: string, title: string, location: { city?: string | null; state?: string | null; remote?: boolean; raw?: string }): string {
  const loc = location.remote && !location.city
    ? "remote"
    : [location.city, location.state].filter(Boolean).join("-").toLowerCase().replace(/[^a-z0-9-]+/g, "") || (location.raw ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 40);
  return `${normalizeCompanyName(company)}|${normalizeTitle(title)}|${loc}`;
}

function shingles(text: string, k = 5): Set<string> {
  const words = text.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(Boolean);
  const out = new Set<string>();
  for (let i = 0; i + k <= words.length; i++) out.add(words.slice(i, i + k).join(" "));
  if (out.size === 0 && words.length) out.add(words.join(" "));
  return out;
}

const NUM_HASHES = 64;

/** MinHash signature (64 x 32-bit hex) for near-duplicate description detection. */
export function minhash(text: string): string[] {
  const sh = [...shingles(text)];
  const sig: number[] = new Array(NUM_HASHES).fill(0xffffffff);
  for (const s of sh) {
    const h = createHash("sha256").update(s).digest();
    for (let i = 0; i < NUM_HASHES; i++) {
      // Derive 64 hash functions from 32 bytes via two 16-bit windows + index mixing.
      const a = h.readUInt32BE((i % 8) * 4);
      const v = (Math.imul(a ^ (i * 0x9e3779b1), 0x85ebca6b) >>> 0) ^ (i * 2654435761 >>> 0);
      if ((v >>> 0) < sig[i]) sig[i] = v >>> 0;
    }
  }
  return sig.map((n) => n.toString(16));
}

export function signatureSimilarity(a: string[], b: string[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let eq = 0;
  for (let i = 0; i < a.length; i++) if (a[i] === b[i]) eq++;
  return eq / a.length;
}

export function hashText(text: string): string {
  return createHash("sha1").update(text).digest("hex");
}

/** Title similarity using token Jaccard on normalized titles. */
export function titleSimilarity(a: string, b: string): number {
  const ta = new Set(normalizeTitle(a).split(" "));
  const tb = new Set(normalizeTitle(b).split(" "));
  const inter = [...ta].filter((x) => tb.has(x)).length;
  return inter / (ta.size + tb.size - inter || 1);
}
