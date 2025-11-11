/**
 * 🌐 IPTV Token M3U8 Proxy Worker
 * Works with .m3u8 (token-based) and .ts files
 * Fixes CORS + rewrites relative segment URLs
 * Deploy on: https://dash.cloudflare.com → Workers → Create → Import from GitHub
 */

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const target = url.searchParams.get("u");
    if (!target) {
      return new Response("❌ Missing ?u= parameter", { status: 400 });
    }

    try {
      // Fetch original stream or playlist
      const res = await fetch(target, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
          "Referer": target,
          "Origin": "https://"+url.hostname
        },
      });

      let body = await res.text();
      const contentType = res.headers.get("Content-Type") || "";

      // ✅ If M3U8: fix relative .ts or .m3u8 segment URLs
      if (
        contentType.includes("application/vnd.apple.mpegurl") ||
        target.endsWith(".m3u8")
      ) {
        const base = target.substring(0, target.lastIndexOf("/") + 1);
        body = body.replace(
          /^(?!#)(?!https?:\/\/)(.*\.(ts|m3u8).*)$/gm,
          (m) => base + m
        );
      }

      return new Response(body, {
        status: res.status,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET,HEAD,OPTIONS",
          "Access-Control-Allow-Headers": "*",
          "Content-Type": contentType || "application/vnd.apple.mpegurl",
          "Cache-Control": "no-cache"
        },
      });
    } catch (err) {
      return new Response("Proxy error: " + err.message, { status: 502 });
    }
  },
};
