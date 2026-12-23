import { mkdirSync, writeFileSync, cpSync, rmSync } from "node:fs";
import cfg from "./site.config.mjs";
import { trips, guides, faqs } from "./src/content.mjs";

const host = process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || "localhost:3000";
const base = host.startsWith("http") ? host.replace(/\/$/, "") : `https://${host}`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
const pages = [];

function page(path, { title, desc, body, schema = [], crumbs = [] }) {
  const url = base + (path === "/" ? "/" : path);
  const full = `${title} | ${cfg.name}`;
  const trail = crumbs.length ? ld({ "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [["Home", "/"], ...crumbs].map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: base + p })) }) : "";
  const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${base}/og.png"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/styles.css">
${schema.map(ld).join("")}${trail}
</head><body>
<a class="skip" href="#main">Skip to content</a>
<header><div class="wrap nav"><a class="brand" href="/">${esc(cfg.name)}</a>
<nav><a href="/trips">Trips</a><a href="/how-it-works">How it works</a><a href="/guides">Guides</a><a href="/for-advisors">For advisors</a></nav>
<a class="btn" href="/find-an-advisor">Find my advisor</a></div></header>
<main id="main">${body}</main>
<footer><div class="wrap"><p><strong>${esc(cfg.name)}</strong> connects travelers with independent travel advisors.</p>
<p><a href="/privacy">Privacy</a>${cfg.email ? ` · <a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a>` : ""}${cfg.sellerOfTravel ? ` · Seller of Travel: ${esc(cfg.sellerOfTravel)}` : ""}</p></div></footer>
<script defer src="/app.js"></script><script defer src="/_vercel/insights/script.js"></script>
</body></html>`;
  const file = path === "/" ? "dist/index.html" : `dist${path}.html`;
  mkdirSync(file.slice(0, file.lastIndexOf("/")), { recursive: true });
  writeFileSync(file, html);
  if (path !== "/404") pages.push(url);
}

const hero = (h1, sub, cta = true) => `<section class="hero"><div class="wrap"><h1>${h1}</h1><p>${sub}</p>${cta ? `<a class="btn big" href="/find-an-advisor">Find my advisor</a>` : ""}</div></section>`;
const tripCards = () => `<div class="grid">${trips.map(t => `<a class="card" href="/trips/${t.slug}"><h3>${t.name}</h3><p>${t.blurb}</p></a>`).join("")}</div>`;
const guideCards = () => `<div class="grid">${guides.map(g => `<a class="card" href="/guides/${g.slug}"><h3>${g.title}</h3><p>${g.desc}</p></a>`).join("")}</div>`;
const faqBlock = () => faqs.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("");
const steps = `<ol class="steps"><li><h3>Tell us the trip</h3><p>Where, when, who and a rough budget. A few minutes.</p></li><li><h3>Meet your advisor</h3><p>We connect you with someone whose focus fits.</p></li><li><h3>Travel with backup</h3><p>Your advisor plans, books and stays reachable.</p></li></ol>`;
const sec = (h, inner, alt) => `<section class="${alt ? "alt" : ""}"><div class="wrap"><h2>${h}</h2>${inner}</div></section>`;
const list = a => `<ul>${a.map(x => `<li>${x}</li>`).join("")}</ul>`;

page("/", { title: cfg.tagline, desc: "Tell us about your trip and get matched with an independent travel advisor for honeymoons, cruises, family vacations, Europe and groups.",
  schema: [
    { "@context": "https://schema.org", "@type": "TravelAgency", name: cfg.name, url: base + "/", image: base + "/og.png", ...(cfg.email && { email: cfg.email }) },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }],
  body: hero("Your trip, planned by a real person", "Skip the forty open tabs. Tell us where you want to go and we'll connect you with an independent travel advisor.")
    + sec("How it works", steps) + sec("What are you planning?", tripCards(), true)
    + sec("Why use an advisor", list(["One person who knows your plans", "Advice on where not to stay, not just where to stay", "Some advisors can add supplier perks such as breakfast or resort credit", "Someone to call when plans change"]))
    + sec("Read before you book", guideCards(), true) + sec("Common questions", faqBlock()) });

page("/trips", { title: "Trip Types We Match", desc: "Advisors for honeymoons, cruises, family vacations, all-inclusive resorts, Europe and group travel.", crumbs: [["Trips", "/trips"]],
  body: hero("What are you planning?", "Pick the trip closest to yours.", false) + sec("Trip types", tripCards()) });

for (const t of trips) page(`/trips/${t.slug}`, { title: t.title, desc: t.intro.slice(0, 155), crumbs: [["Trips", "/trips"], [t.name, `/trips/${t.slug}`]],
  schema: [{ "@context": "https://schema.org", "@type": "Service", name: t.title, provider: { "@type": "TravelAgency", name: cfg.name, url: base + "/" } }],
  body: `<section class="hero"><div class="wrap"><h1>${t.title}</h1><p>${t.intro}</p><a class="btn big" href="/find-an-advisor?trip=${t.slug}">Find my advisor</a></div></section>`
    + sec("How an advisor helps", list(t.help)) + sec("Questions worth asking", list(t.ask), true) + sec("Other trips", tripCards()) });

page("/guides", { title: "Travel Planning Guides", desc: "Plain guides to working with travel advisors and planning big trips.", crumbs: [["Guides", "/guides"]],
  body: hero("Planning guides", "Short, practical answers before you book.", false) + sec("All guides", guideCards()) });

for (const g of guides) page(`/guides/${g.slug}`, { title: g.title, desc: g.desc, crumbs: [["Guides", "/guides"], [g.title, `/guides/${g.slug}`]],
  schema: [{ "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.desc, publisher: { "@type": "Organization", name: cfg.name } }],
  body: `<article class="wrap prose"><h1>${g.title}</h1><p class="lead">${g.desc}</p>${g.sections.map(([h, p]) => `<h2>${h}</h2><p>${p}</p>`).join("")}<p><a class="btn big" href="/find-an-advisor">Find my advisor</a></p></article>` });

page("/how-it-works", { title: "How Advisor Matching Works", desc: "From trip request to a named travel advisor in three steps.", crumbs: [["How it works", "/how-it-works"]],
  body: hero("How it works", "Three steps and no obligation.") + sec("The steps", steps)
    + (cfg.advisors.length ? sec("Our advisors", `<div class="grid">${cfg.advisors.map(a => `<a class="card" href="${esc(a.url)}"><h3>${esc(a.name)}</h3><p><strong>${esc(a.specialty)}</strong> · ${esc(a.location)}</p><p>${esc(a.bio)}</p></a>`).join("")}</div>`, true) : "")
    + sec("Common questions", faqBlock()) });

const opt = (v, t) => `<option value="${v}">${t}</option>`;
page("/find-an-advisor", { title: "Find a Travel Advisor", desc: "Tell us about your trip and get matched with an independent travel advisor.", crumbs: [["Find an advisor", "/find-an-advisor"]],
  body: `<div class="wrap prose"><h1>Tell us about your trip</h1><p class="lead">Free to send. No obligation to book.</p>
<form data-lead="traveler" method="post" action="/api/inquiry">
<label>Trip type<select name="trip" required>${opt("", "Choose one")}${trips.map(t => opt(t.slug, t.name)).join("")}${opt("other", "Something else")}</select></label>
<label>Destination or ideas<input name="destination" maxlength="200" placeholder="Italy, somewhere warm, not sure yet"></label>
<div class="two"><label>When<input name="when" maxlength="100" placeholder="June 2027"></label><label>Travelers<input name="travelers" type="number" min="1" max="500"></label></div>
<label>Total budget<select name="budget">${["Not sure", "Under $3,000", "$3,000–$7,500", "$7,500–$15,000", "Over $15,000"].map(b => opt(b, b)).join("")}</select></label>
<label>Anything we should know<textarea name="notes" rows="4" maxlength="2000"></textarea></label>
<div class="two"><label>Your name<input name="name" required maxlength="100" autocomplete="name"></label><label>Email<input name="email" type="email" required maxlength="150" autocomplete="email"></label></div>
<label class="hp" aria-hidden="true">Leave blank<input name="company" tabindex="-1" autocomplete="off"></label>
<label class="check"><input type="checkbox" name="consent" value="yes" required> Share my request with a travel advisor who may contact me by email.</label>
<button class="btn big">Send my request</button><p class="status" role="status" aria-live="polite"></p></form></div>` });

page("/for-advisors", { title: "Join as an Independent Travel Advisor", desc: "Independent travel advisors: tell us your specialty to receive matched trip requests.", crumbs: [["For advisors", "/for-advisors"]],
  body: `<div class="wrap prose"><h1>Run your own practice? Get trip requests that fit it.</h1><p class="lead">Tell us your specialty and we'll be in touch.</p>
<form data-lead="advisor" method="post" action="/api/inquiry">
<div class="two"><label>Your name<input name="name" required maxlength="100"></label><label>Email<input name="email" type="email" required maxlength="150"></label></div>
<label>Specialty<input name="destination" required maxlength="200" placeholder="Cruises, safaris, honeymoons"></label>
<label>Host agency, website and registrations<textarea name="notes" rows="4" maxlength="2000"></textarea></label>
<label class="hp" aria-hidden="true">Leave blank<input name="company" tabindex="-1" autocomplete="off"></label>
<label class="check"><input type="checkbox" name="consent" value="yes" required> You may contact me by email.</label>
<button class="btn big">Send</button><p class="status" role="status" aria-live="polite"></p></form></div>` });

page("/privacy", { title: "Privacy", desc: "What we collect and how we use it.",
  body: `<article class="wrap prose"><h1>Privacy</h1><p>We collect what you type into our forms, plus the campaign tags in the link that brought you here. We use it to answer you and, for trip requests, share it with a travel advisor. Our hosting and email providers process it for us. We do not sell it.</p><p>To have your request deleted, ${cfg.email ? `email ${esc(cfg.email)}` : "reply to any email you receive from us"}.</p></article>` });

page("/404", { title: "Page not found", desc: "That page does not exist.", body: hero("That page took a detour", "It isn't here. Start from the home page or send us your trip.") });

cpSync("static", "dist", { recursive: true });
writeFileSync("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(u => `<url><loc>${u}</loc></url>`).join("")}</urlset>`);
writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${base}/sitemap.xml\n`);
console.log(`Built ${pages.length} pages for ${base}`);
