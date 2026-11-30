'use strict';
// Vorlagen: erzeugen das HTML einer Seite. Keine Textinhalte hier, nur Struktur.
const BASE = 'https://coralheartstudio.github.io/';
const VERSION = '1.0.18'; // Version der Seite: gleiche Zahl wie im ZIP-Namen upload/coralheartstudio-<Version>.zip
const X_URL = 'https://x.com/CoralHeartStudi';
const APPS_SEITEN = ['lovebarometer', 'atoll', 'appbelix'];
const ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E%F0%9F%92%97%3C/text%3E%3C/svg%3E";
const HERZ = '<svg viewBox="0 0 64 58" aria-hidden="true"><path fill="currentColor" d="M32 57C-14 24 6-6 24 3c4 2 7 5 8 9 1-4 4-7 8-9 18-9 38 21-8 54z"/></svg>';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = s => esc(s).replace(/"/g, '&quot;');
const fill = (t, m) => t.replace(/\{(\w+)\}/g, (x, k) => (k in m ? m[k] : x));
const ordner = (lang, seite) => (lang === 'de' ? '' : lang + '/') + (seite === 'index' ? '' : seite + '/');
const url = (lang, seite) => BASE + ordner(lang, seite);
const tiefe = (lang, seite) => (lang === 'de' ? 0 : 1) + (seite === 'index' ? 0 : 1);
const praefix = (lang, seite) => '../'.repeat(tiefe(lang, seite));
const rel = (von, lang, seite) => praefix(von.lang, von.seite) + ordner(lang, seite);

function bloecke(blocks) {
  let out = '';
  blocks.forEach((b, i) => {
    let h;
    if ('item' in b) h = `<p class="item">${esc(b.item)}</p>`;
    else if ('p' in b) h = `<p>${esc(b.p)}</p>`;
    else if ('h' in b) h = `<h2>${esc(b.h)}</h2>`;
    else { const t = b.ul ? 'ul' : 'ol'; h = `<${t}>${b[t].map(x => `<li>${esc(x)}</li>`).join('')}</${t}>`; }
    const davor = blocks[i - 1];
    out += i === 0 ? h : ('item' in b && davor && 'item' in davor ? h : '\n' + h);
  });
  return out;
}

function schalter(ctx) {
  const { lang, gebaut, seite, sprachen, hatSeite } = ctx;
  const li = gebaut.map(k => {
    const s = sprachen[k];
    const ziel = hatSeite(k, seite) ? seite : 'index';
    return `<li><a href="${rel(ctx, k, ziel)}" hreflang="${s.hreflang}" lang="${s.hreflang}" data-l="${k}"${k === lang ? ' aria-current="true"' : ''}>${esc(s.name)}</a></li>`;
  }).join('');
  const cur = sprachen[lang];
  return `<details class="lang"><summary aria-label="${attr(ctx.ui.sprache + ': ' + cur.name)}"><span aria-hidden="true">🌐</span> ${esc(cur.name)}</summary><ul>${li}</ul></details>`;
}

function kopf(ctx, titel, beschr, ldjson) {
  const { lang, seite, sprachen, gebaut, hatSeite } = ctx;
  const s = sprachen[lang];
  const gruppe = gebaut.filter(k => hatSeite(k, seite));
  const xdef = gruppe.includes('en') ? 'en' : 'de';
  const alt = gruppe.map(k => `<link rel="alternate" hreflang="${sprachen[k].hreflang}" href="${url(k, seite)}">`).join('\n')
    + `\n<link rel="alternate" hreflang="x-default" href="${url(xdef, seite)}">`;
  const erkenn = lang === 'de' ? `<script src="${praefix(lang, seite)}sprache.js"></script>\n` : '';
  return `<!doctype html>
<html lang="${s.hreflang}"${s.rtl ? ' dir="rtl"' : ''}><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#04050C"><meta name="color-scheme" content="dark">
<title>${esc(titel)}</title>
<meta name="description" content="${attr(beschr)}">
<link rel="canonical" href="${url(lang, seite)}">
${alt}
<link rel="icon" href="${ICON}">
<meta property="og:type" content="website"><meta property="og:title" content="${attr(titel)}"><meta property="og:description" content="${attr(beschr)}"><meta property="og:url" content="${url(lang, seite)}"><meta property="og:locale" content="${s.og}">
${erkenn}<link rel="stylesheet" href="${praefix(lang, seite)}style.css">
<script type="application/ld+json">${JSON.stringify(ldjson).replace(/</g, '\\u003c')}</script>
</head><body>
`;
}

function menue(ctx) {
  const { lang, seite, ui, apps, hatSeite } = ctx;
  const nav = apps.filter(a => hatSeite(lang, a.id)).map(a =>
    `<a href="${rel(ctx, lang, a.id)}"${seite === a.id ? ' aria-current="page"' : ''}>${esc(a.name)}</a>`).join('');
  return `<header class="top"><a class="brand" href="${rel(ctx, lang, 'index')}"><span>Coral Heart Studio</span></a><nav aria-label="${attr(ui.nav)}">${nav}</nav>${schalter(ctx)}</header>\n<main>\n`;
}

function fuss(ctx) {
  const { lang, seite, ui } = ctx;
  const p = praefix(lang, seite);
  const de = lang === 'de';
  const l = (pfad, t) => `<a href="${p}${pfad}/"${de ? '' : ' hreflang="de"'}>${esc(t)}</a>`;
  return `</main>\n<footer><p>© 2026 Coral Heart Studio · v${VERSION}</p><p>${l('impressum', ui.impressum)}${l('datenschutz', ui.datenschutz)}<a href="${X_URL}" target="_blank" rel="noopener me">X</a></p>${ui.fuss_hinweis ? `<p>${esc(ui.fuss_hinweis)}</p>` : ''}</footer>\n<script src="${p}site.js" defer></script>\n</body></html>`;
}

function startseite(ctx) {
  const { lang, ui, apps, inhalt, hatSeite } = ctx;
  const p = praefix(lang, 'index');
  const karten = apps.filter(a => hatSeite(lang, a.id)).map(a =>
    `<a class="app glass" href="${rel(ctx, lang, a.id)}"><img class="ic" src="${p}img/${a.id}.webp" width="256" height="256" alt="${attr(fill(ui.icon_alt, { app: a.name }))}"><div><h2>${esc(a.name)}</h2><p>${esc(inhalt[a.id].kurz)}</p></div></a>`).join('');
  const ld = { '@context': 'https://schema.org', '@type': 'Organization', name: 'Coral Heart Studio', url: url(lang, 'index') };
  return kopf(ctx, ui.start_titel, ui.start_beschr, ld) + menue(ctx)
    + `<section class="hero"><div class="hh">${HERZ}</div><h1>Coral Heart Studio</h1></section>\n`
    + `<section class="apps" aria-label="${attr(ui.apps_liste)}">${karten}</section>\n`
    + `<p class="note">${esc(ui.hinweis_neu)}</p>\n` + fuss(ctx);
}

function appseite(ctx, app) {
  const { lang, seite, ui, inhalt, sprachen } = ctx;
  const c = inhalt[app.id];
  const p = praefix(lang, seite);
  const titel = fill(ui.titel_zusatz, { titel: c.titel });
  const beschr = c.kurz + ' ' + ui.play_gratis;
  const hl = sprachen[lang].play;
  const playUrl = `https://play.google.com/store/apps/details?id=${app.play}` + (hl ? `&hl=${hl}` : '');
  const ld = { '@context': 'https://schema.org', '@type': 'MobileApplication', name: app.name, operatingSystem: 'ANDROID', applicationCategory: app.kategorie, description: c.kurz, downloadUrl: playUrl, url: url(lang, seite), image: BASE + 'img/' + app.id + '.webp', offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, author: { '@type': 'Organization', name: 'Coral Heart Studio', url: url(lang, 'index') } };
  let test = '';
  if (app.test) {
    const grp = `<a href="${app.test}" rel="noopener">${esc(ui.test_gruppe)}</a>`;
    const m = { app: esc(app.name), btn: esc(ui.play_btn) };
    test = `<!--TEST--><section class="hinweis glass"><h2>${esc(ui.test_titel)}</h2><p>${fill(esc(ui.test_einleitung), m)}</p><ol><li>${fill(esc(ui.test_1), { gruppe: grp })}</li><li>${esc(ui.test_2)}</li><li>${fill(esc(ui.test_3), m)}</li></ol></section><!--/TEST-->`;
  }
  const links = `<a href="${app.datenschutz}" rel="noopener">${esc(ui.app_datenschutz)}</a>` + (app.browser ? `<a href="${app.browser}" rel="noopener">${esc(ui.app_browser)}</a>` : '');
  return kopf(ctx, titel, beschr, ld) + menue(ctx)
    + `<section class="detail"><img class="ic big" src="${p}img/${app.id}.webp" width="256" height="256" alt="${attr(fill(ui.icon_alt, { app: app.name }))}"><div><h1>${esc(c.titel)}</h1><p class="lead">${esc(c.kurz)}</p><p><a class="btn" href="${attr(playUrl)}" rel="noopener">${esc(ui.play_btn)}</a></p></div></section>\n`
    + test + '\n'
    + `<section class="text">${bloecke(c.blocks)}<p class="links">${links}</p><p><a href="${rel(ctx, lang, 'index')}">${esc(ui.alle_apps)}</a></p></section>\n` + fuss(ctx);
}

module.exports = { VERSION, BASE, APPS_SEITEN, url, ordner, startseite, appseite };
