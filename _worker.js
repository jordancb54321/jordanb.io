import birdPhotos from './birds/bird-photos.js';

const birdIds = new Set(birdPhotos.map(photo => photo.id));
const eventIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function saveBirdGuess(request, env) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  if (request.headers.get('Origin') !== new URL(request.url).origin) return new Response(null, { status: 403 });
  if (request.headers.get('Content-Type') !== 'application/json') return new Response(null, { status: 415 });
  const size = Number(request.headers.get('Content-Length'));
  if (!size || size > 1024) return new Response(null, { status: 413 });

  const event = await request.json().catch(() => null);
  if (!event || typeof event.eventId !== 'string' || !eventIdPattern.test(event.eventId) ||
      !birdIds.has(event.shownBird) || !Array.isArray(event.offeredBirds)) {
    return new Response(null, { status: 400 });
  }
  const { eventId, mode, shownBird, guessedBird, offeredBirds } = event;
  const validChoice = mode === 'identify' && offeredBirds.length === 4 &&
    new Set(offeredBirds).size === 4 && offeredBirds.every(id => birdIds.has(id)) &&
    offeredBirds.includes(shownBird) && offeredBirds.includes(guessedBird);
  const validTyped = mode === 'type' && offeredBirds.length === 0 &&
    (guessedBird === null || birdIds.has(guessedBird));
  if (!validChoice && !validTyped) return new Response(null, { status: 400 });
  if (!env.BIRD_STATS) return new Response(null, { status: 503 });

  await env.BIRD_STATS.prepare(
    'INSERT INTO bird_guesses (event_id, mode, shown_bird, guessed_bird, offered_birds) ' +
    'VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(event_id) DO NOTHING'
  ).bind(eventId, mode, shownBird, guessedBird, JSON.stringify(offeredBirds)).run();
  return new Response(null, { status: 204 });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.hostname === "www.jordanb.io" || url.hostname === "jordanb-io.pages.dev") {
      url.hostname = "jordanb.io";
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }

    if (url.pathname === "/api/bird-guesses") return saveBirdGuess(request, env);

    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);

    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    headers.set(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; worker-src 'self'; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests",
    );
    const geolocation = ["/map", "/map/", "/map/index.html"].includes(url.pathname) ? "self" : "";
    headers.set("Permissions-Policy", `camera=(), microphone=(), geolocation=(${geolocation}), payment=(), usb=(), serial=()`);
    headers.set("X-Frame-Options", "DENY");
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

    if (url.pathname === "/fractal/app.js") {
      headers.set("Cache-Control", "public, max-age=0, must-revalidate");
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
