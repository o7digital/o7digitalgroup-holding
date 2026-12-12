import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import { languages } from './src/data/catalogue.js';
import { pagePath } from './src/data/legal.js';

process.chdir(path.dirname(fileURLToPath(import.meta.url)));
const read = file => fs.readFileSync('dist/'+file,'utf8');
const pages = languages.flatMap(lang => ['home', 'legal'].map(page => {
  const route = pagePath(lang, page);
  return { lang, page, route, source: read(route.slice(1) + 'index.html') };
}));
const standaloneRoutes = new Map(pages.map(({ lang, page, route }) => {
  const query = new URLSearchParams();
  if (lang !== 'fr') query.set('lang', lang);
  if (page === 'legal') query.set('page', page);
  return [route, '?' + query.toString().replaceAll('&', '&amp;')];
}));
const data=(url,type)=>'data:'+type+';base64,'+fs.readFileSync('dist'+url).toString('base64');
const home = pages.find(({ lang, page }) => lang === 'fr' && page === 'home').source;
const assets = Object.fromEntries([...home.matchAll(/src="(\/[^"]+\.webp)"/g)].map(([,url])=>[url,data(url,'image/webp')]));
const localized = pages.map(({ lang, page, source }) => {
 const html=source.split('<body>')[1].split('<script>')[0]
   .replaceAll('src="/','data-asset="/')
   .replace(/href="(\/[^"#]*)(#[^"]*)?"/g, (link, route, hash = '') => {
     const standalone = standaloneRoutes.get(route);
     return standalone ? 'href="' + standalone + hash + '"' : link;
   });
 return '<template id="view-'+lang+'-'+page+'" data-title="'+source.match(/<title>(.*?)<\/title>/)[1]+'">'+html+'</template>';
}).join('\n');
const client=home.split('<script>')[1].split('</script>')[0];
const head=home.split('<body>')[0].replaceAll('/man-sub.ttf',data('/man-sub.ttf','font/ttf'));
const doc=head+'<body>'+localized+'<script>\n'+
`const assets=${JSON.stringify(assets)};
function loadPage(){
  const url=new URL(location.href);
  const requestedLanguage=url.searchParams.get('lang');
  const lang=${JSON.stringify(languages)}.includes(requestedLanguage)?requestedLanguage:'fr';
  const page=url.searchParams.get('page')==='legal'?'legal':'home';
  const template=document.querySelector('#view-'+lang+'-'+page);
  document.title=template.dataset.title;
  document.documentElement.lang=lang;
  const view=template.content.cloneNode(true);
  view.querySelectorAll('[data-asset]').forEach(el=>el.src=assets[el.dataset.asset]);
  document.body.prepend(view);
}
loadPage();
`+ client+'\n</script></body></html>';
fs.writeFileSync('o7_Digital_Group_San_Diego.html',doc);
