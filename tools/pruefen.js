#!/usr/bin/env node
'use strict';
// Prüft die erzeugten Seiten. Aufruf im Projektstamm: node tools/pruefen.js (nach tools/bauen.js).
// Ende mit Exit-Code 1, wenn etwas nicht stimmt.
const fs = require('fs');
const path = require('path');
const V = require('../vorlagen/seiten.js');
const root = path.join(__dirname, '..');
const lies = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const ex = p => fs.existsSync(path.join(root, p));
const fehler = [];
const err = (seite, t) => fehler.push(`${seite}: ${t}`);

const sprachen = {};
lies('quellen/sprachen.json').forEach(([k, name, hreflang, og, play, rtl]) => { sprachen[k] = { name, hreflang, og, play, rtl: !!rtl }; });
const apps = lies('quellen/apps.json');
const gebaut = Object.keys(sprachen).filter(k => ex(`quellen/ui/${k}.json`));
const seitenVon = k => ['index', ...apps.map(a => a.id).filter(id => ex(`quellen/seiten/${k}/${id}.json`))];
const datei = (k, s) => V.ordner(k, s) + 'index.html';

const DEUTSCH = ['Bei Google Play laden', 'Alle Apps', 'Datenschutzerklärung', 'Im Browser öffnen', 'Geschlossener Test', ' und ', ' nicht ', ' für ', 'kostenlos', 'Unsere Apps', 'Neue Apps'];
const titel = new Map(), beschr = new Map();
const gruppen = {}; // seite -> { sprache: Set(hreflang-Einträge) }
let anzahl = 0;

gebaut.forEach(k => seitenVon(k).forEach(s => {
  const id = `${k}/${s}`;
  const f = datei(k, s);
  if (!ex(f)) return err(id, `Datei fehlt: ${f}`);
  anzahl++;
  const h = fs.readFileSync(path.join(root, f), 'utf8');
  const sp = sprachen[k];
  const lang = (h.match(/<html lang="([^"]*)"/) || [])[1];
  if (lang !== sp.hreflang) err(id, `lang ist "${lang}", erwartet "${sp.hreflang}"`);
  if (/<html[^>]*dir="rtl"/.test(h) !== sp.rtl) err(id, 'dir stimmt nicht');
  const t = (h.match(/<title>([^<]*)<\/title>/) || [])[1];
  const d = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1];
  if (!t) err(id, 'Titel fehlt'); else if (titel.has(t)) err(id, `Titel doppelt mit ${titel.get(t)}`); else titel.set(t, id);
  if (!d) err(id, 'Beschreibung fehlt'); else if (beschr.has(d)) err(id, `Beschreibung doppelt mit ${beschr.get(d)}`); else beschr.set(d, id);
  const can = (h.match(/<link rel="canonical" href="([^"]*)"/) || [])[1];
  if (can !== V.url(k, s)) err(id, `canonical ${can}`);
  // hreflang-Gruppe
  const alt = {};
  [...h.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].forEach(m => { alt[m[1]] = m[2]; });
  (gruppen[s] = gruppen[s] || {})[k] = alt;
  const erwartet = {};
  gebaut.filter(x => seitenVon(x).includes(s)).forEach(x => { erwartet[sprachen[x].hreflang] = V.url(x, s); });
  erwartet['x-default'] = V.url(erwartet.en ? 'en' : 'de', s);
  if (JSON.stringify(Object.entries(alt).sort()) !== JSON.stringify(Object.entries(erwartet).sort())) err(id, 'hreflang-Gruppe unvollständig oder falsch');
  if (!alt[sp.hreflang] || alt[sp.hreflang] !== can) err(id, 'hreflang verweist nicht auf die Seite selbst');
  // Sprachwähler
  const sw = [...h.matchAll(/data-l="([^"]+)"/g)].map(m => m[1]);
  if (JSON.stringify(sw) !== JSON.stringify(gebaut)) err(id, 'Sprachwähler enthält nicht alle gebauten Sprachen');
  if (k === 'de' && !h.includes('sprache.js')) err(id, 'Spracherkennung fehlt');
  if (k !== 'de' && h.includes('sprache.js')) err(id, 'Sprachfassung darf nicht umleiten');
  // Play-Link
  if (s !== 'index') {
    const m = h.match(/class="btn" href="([^"]*)"/);
    const pl = m && m[1].replace(/&amp;/g, '&');
    if (!pl) err(id, 'Play-Link fehlt');
    else if (sp.play ? !pl.endsWith('&hl=' + sp.play) : /[?&]hl=/.test(pl)) err(id, `Play-Link ${pl} passt nicht zu hl=${sp.play}`);
  }
  // Platzhalter und deutsche Reste
  const sichtbar = h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<!--.*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&');
  if (/\{\w+\}|undefined|\[object|\bnull\b|\bTODO\b/.test(sichtbar)) err(id, 'Platzhalter oder Platzhaltertext gefunden');
  if (k !== 'de') DEUTSCH.forEach(w => { if (sichtbar.includes(w)) err(id, `deutscher Text in Fremdsprache: "${w.trim()}"`); });
  // Links
  [...h.matchAll(/(?:href|src)="([^"]*)"/g)].forEach(m => {
    const u = m[1];
    if (/^(https?:|mailto:|data:|#)/.test(u)) return;
    const ziel = path.normalize(path.join(path.dirname(f), u));
    const p = u === '' ? f : (u.endsWith('/') ? path.join(ziel, 'index.html') : ziel);
    if (!ex(p)) err(id, `interner Link ungültig: ${u}`);
  });
}));

// Gegenseitigkeit: jede Seite, auf die verwiesen wird, verweist zurück
Object.entries(gruppen).forEach(([s, m]) => Object.entries(m).forEach(([k, alt]) => {
  Object.entries(alt).forEach(([code, href]) => {
    if (code === 'x-default') return;
    const x = gebaut.find(g => sprachen[g].hreflang === code);
    if (!x || !m[x] || m[x][sprachen[k].hreflang] !== V.url(k, s)) err(`${k}/${s}`, `${code} verweist nicht zurück`);
  });
}));

// Sitemap
const sm = ex('sitemap.xml') ? fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8') : '';
const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
gebaut.forEach(k => seitenVon(k).forEach(s => { if (!locs.includes(V.url(k, s))) err('sitemap.xml', `fehlt: ${V.url(k, s)}`); }));
['impressum', 'datenschutz'].forEach(s => { if (!locs.includes(V.BASE + s + '/')) err('sitemap.xml', `fehlt: ${s}`); });
if (locs.length !== anzahl + 2) err('sitemap.xml', `${locs.length} Einträge, erwartet ${anzahl + 2}`);

console.log(`Geprüft: ${anzahl} Seiten, Sprachen: ${gebaut.join(' ')}`);
if (fehler.length) { console.log(fehler.join('\n')); console.log(`${fehler.length} Fehler`); process.exit(1); }
console.log('Alles in Ordnung.');
