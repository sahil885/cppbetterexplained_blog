// Tell Bing (and the other IndexNow search engines) about new and updated
// pages straight after a production build, instead of waiting for them to
// recrawl the sitemap. Bing is the site's best search traffic source.
//
// How it works: compare the sitemap that was just built (dist/) with the one
// the live site is still serving. Any URL that is new, or whose <lastmod>
// changed, is sent to IndexNow. If the live sitemap can't be read, it falls
// back to URLs whose lastmod is within the last 7 days.
//
// It only runs on Vercel production builds (VERCEL_ENV=production) and never
// fails the build: every problem is logged and skipped.
// Dry run locally: INDEXNOW_DRY_RUN=1 node scripts/indexnow.mjs
import { readFile } from "node:fs/promises";

const SITE = "https://www.cppbetterexplained.com";
const KEY = "5c97b8bf9c04258a8448a967e50333ff"; // also served at /5c97b8bf9c04258a8448a967e50333ff.txt (public/)
const ENDPOINT = "https://api.indexnow.org/indexnow";
const FALLBACK_DAYS = 7;
const DRY_RUN = process.env.INDEXNOW_DRY_RUN === "1";

function parseSitemap(xml) {
  const map = new Map();
  for (const m of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = m[1].match(/<loc>([^<]+)<\/loc>/)?.[1];
    const lastmod = m[1].match(/<lastmod>([^<]+)<\/lastmod>/)?.[1] ?? "";
    if (loc) map.set(loc, lastmod);
  }
  return map;
}

async function fetchText(url, ms = 10000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(t);
  }
}

async function main() {
  if (process.env.VERCEL_ENV !== "production" && !DRY_RUN) {
    console.log("[indexnow] not a production build, skipping");
    return;
  }
  const built = parseSitemap(await readFile("dist/sitemap-0.xml", "utf8"));

  let changed;
  try {
    const live = parseSitemap(
      process.env.INDEXNOW_LIVE_SITEMAP_FILE
        ? await readFile(process.env.INDEXNOW_LIVE_SITEMAP_FILE, "utf8")
        : await fetchText(`${SITE}/sitemap-0.xml`)
    );
    changed = [...built].filter(([loc, mod]) => live.get(loc) !== mod).map(([loc]) => loc);
    console.log(`[indexnow] ${changed.length} new or updated URLs vs the live sitemap`);
  } catch (err) {
    const cutoff = Date.now() - FALLBACK_DAYS * 864e5;
    changed = [...built].filter(([, mod]) => mod && Date.parse(mod) >= cutoff).map(([loc]) => loc);
    console.log(`[indexnow] live sitemap unavailable (${err.message}); ${changed.length} URLs changed in the last ${FALLBACK_DAYS} days`);
  }

  if (changed.length === 0) return;
  const body = {
    host: new URL(SITE).host,
    key: KEY,
    keyLocation: `${SITE}/${KEY}.txt`,
    urlList: changed.slice(0, 10000),
  };
  if (DRY_RUN) {
    console.log("[indexnow] dry run, would submit:\n" + body.urlList.join("\n"));
    return;
  }
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    console.log(`[indexnow] submitted ${body.urlList.length} URLs: HTTP ${res.status}`);
  } finally {
    clearTimeout(t);
  }
}

main().catch(err => console.log(`[indexnow] skipped: ${err.message}`));
