// @ts-nocheck
// First-party reverse proxy for self-hosted Umami (Cloudflare Pages Function).
//
// Why: no script from another host runs on the house pages, so the Umami tracker is loaded
// from /stats/script.js on this domain, and this function fetches it from our own
// self-hosted Umami instance (EU/Frankfurt, on Vercel + Neon):
//   /stats/script.js  -> https://stats.frankbueltge.de/script.js  (the tracker code)
// The visits themselves no longer pass through here (2026-12-18): the tracker sends them
// straight to https://stats.frankbueltge.de/api/send (data-host-url in src/layouts/Base.astro).
// Through this proxy Cloudflare drops CF-IPCountry on the way to a host outside Cloudflare,
// and Umami could only locate the Cloudflare data centre; sent straight, it sees the visitor.
// stats.frankbueltge.de shares this site's registrable domain, so the Beifang claim of zero
// third-party requests still holds.
export async function onRequest(context) {
  const { request, params } = context
  const parts = Array.isArray(params.path) ? params.path : [params.path]
  const path = parts.filter(Boolean).join('/')

  // Only the tracker. Everything else on the upstream — its login page, its dashboard, its
  // API, the collector — is not this site's to serve (audit 2026-10-15: /stats/login answered 200).
  if (path !== 'script.js') {
    return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } })
  }

  const upstream = 'https://stats.frankbueltge.de'
  const target = `${upstream}/${path}`

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD', 'content-type': 'text/plain; charset=utf-8' } })
  }

  // Forward only what the upstream needs to serve the tracker code.
  const headers = new Headers()
  for (const h of ['user-agent', 'accept', 'accept-language']) {
    const v = request.headers.get(h)
    if (v) headers.set(h, v)
  }

  const res = await fetch(target, { method: request.method, headers })

  // Re-emit; drop hop-by-hop/encoding headers that don't survive the proxy hop.
  const out = new Headers(res.headers)
  out.delete('content-encoding')
  out.delete('content-length')
  out.delete('transfer-encoding')
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: out })
}
