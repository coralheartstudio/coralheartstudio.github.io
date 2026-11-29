#!/usr/bin/env node
'use strict';
// Erzeugt alle Sprachseiten, sitemap.xml und sprache.js aus quellen/ und vorlagen/.
// Aufruf im Projektstamm: node tools/bauen.js
// Eine Sprache ist "gebaut", sobald quellen/ui/<kennung>.json existiert.
// Eine App-Seite wird für eine Sprache erzeugt, sobald quellen/seiten/<kennung>/<app>.json existiert.
const fs = require('fs');
const path = require('path');
const V = require('../vorlagen/seiten.js');
const root = path.join(__dirname, '..');
const lies = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const da = p => fs.existsSync(path.join(root, p));

const sprachen = {};
const reihenfolge = [];
lies('quellen/sprachen.json').forEach(([k, name, hreflang, og, play, rtl]) => {
  sprachen[k] = { name, hreflang, og, play, rtl: !!rtl };
  reihenfolge.push(k);
});
const apps = lies('quellen/apps.json');
const gebaut = reihenfolge.filter(k => da(`quellen/ui/${k}.json`));
const inhalt = {};
gebaut.forEach(k => {
  inhalt[k] = {};
  apps.forEach(a => { if (da(`quellen/seiten/${k}/${a.id}.json`)) inhalt[k][a.id] = lies(`quellen/seiten/${k}/${a.id}.json`); });
});
const hatSeite = (k, s) => gebaut.includes(k) && (s === 'index' || !!(inhalt[k] && inhalt[k][s]));

const schreibe = (p, text) => {
  const f = path.join(root, p);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text);
};

const urls = [];
gebaut.forEach(k => {
  const ui = lies(`quellen/ui/${k}.json`);
  ['index', ...apps.map(a => a.id)].filter(s => hatSeite(k, s)).forEach(s => {
    const ctx = { lang: k, seite: s, ui, apps, inhalt: inhalt[k], sprachen, gebaut, hatSeite };
    const html = s === 'index' ? V.startseite(ctx) : V.appseite(ctx, apps.find(a => a.id === s));
    schreibe(V.ordner(k, s) + 'index.html', html);
    urls.push(V.url(k, s));
  });
});
urls.push(V.BASE + 'impressum/', V.BASE + 'datenschutz/');
schreibe('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map(u => `<url><loc>${u}</loc></url>`).join('\n') + '\n</urlset>\n');

schreibe('sprache.js', `/* Erzeugt von tools/bauen.js, nicht von Hand ändern. Leitet beim ersten Besuch der deutschen Seiten auf die Systemsprache um. */
(function(){
  try{
    var L=${JSON.stringify(gebaut.filter(k => k !== 'de'))};
    if(/bot|crawl|spider|google|bing|slurp|baidu|yandex|duckduck/i.test(navigator.userAgent||""))return;
    try{if(localStorage.getItem("chs-lang"))return}catch(e){}
    var al={iw:"he","in":"id",tl:"fil"};
    var ls=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||""];
    var k=null;
    for(var i=0;i<ls.length;i++){
      var p=String(ls[i]).toLowerCase().split("-")[0];p=al[p]||p;
      if(p==="de")return;
      if(L.indexOf(p)>-1){k=p;break}
    }
    if(!k)return;
    var path=location.pathname.replace(/index\\.html$/,"");
    var last=path.split("/").filter(Boolean).pop();
    var page=["lovebarometer","atoll","appbelix"].indexOf(last)>-1?last:"";
    var base=page?path.slice(0,path.lastIndexOf(page+"/")):path;
    if(base.slice(-1)!=="/")base+="/";
    var zu=base+k+"/"+(page?page+"/":"");
    location.replace(zu+location.search+location.hash);
  }catch(e){}
})();
`);
console.log('Sprachen:', gebaut.join(' '), '| Seiten:', urls.length - 2);
