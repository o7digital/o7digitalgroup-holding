import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { regions, features, products, services, email, languages, translate } from './src/data/catalogue.js';
import { contactEndpoint, contactOffices, formspreePrivacyUrl } from './src/data/contact.js';
import { legal, legalIdentity, pagePath } from './src/data/legal.js';
import { olivia } from './src/data/olivia.js';
import { industries, portfolioCopy, projects } from './src/data/portfolio.js';

assert.deepEqual([regions.length, features.length, projects.length, products.length, services.length],[4,5,53,6,9]);
assert.equal(new Set(projects.map(project => project.id)).size, projects.length);
for (const project of projects) {
  assert.ok(industries[project.category], project.category);
  assert.ok(existsSync('dist' + project.image), project.image);
  assert.equal(new URL(project.url).protocol, 'https:');
}
assert.equal(email, 'contact@o7digitalgroup.com');
assert.equal(regions[0][1],'San Diego');
assert.equal(regions[0][2],'America/Los_Angeles');
const clock = new Intl.DateTimeFormat('fr-FR', {timeZone:regions[0][2], hour:'2-digit', minute:'2-digit',hourCycle:'h23'});
assert.equal(clock.format(new Date('2026-01-15T18:00:00Z')), '10:00');
assert.equal(clock.format(new Date('2026-07-15T18:00:00Z')), '11:00');
for (const lang of languages) {
  const route = pagePath(lang);
  const html=readFileSync('dist'+route+'index.html','utf8');
  assert.ok(html.includes('<html lang="'+lang+'"'));
  assert.ok(html.includes('rel="canonical" href="https://www.o7digitalgroup.com'+route+'"'));
  assert.ok(html.includes('noindex,nofollow'));
  assert.doesNotMatch(html,/New[ _]York|o7digital\.com|@gmail\.com/i);
  assert.ok(html.includes('San Diego<') && html.includes('data-zone="America/Los_Angeles"'));
  assert.ok(html.includes(lang==='fr'?'San Diego, Californie':'San Diego, California'));
  assert.match(html,/<option\b[^>]*data-key="0"[^>]*>[^<]+San Diego<\/option>/);
  const form = html.match(/<form\b[^>]*id="contact-form"[^>]*>[\s\S]*?<\/form>/)?.[0];
  assert.ok(form, 'Visible contact form');
  assert.ok(form.includes(`action="${contactEndpoint}"`) && form.includes('method="post"'));
  for (const name of ['name', 'email', 'phone', 'country', 'subject', 'message']) {
    assert.ok(form.includes(`name="${name}"`), name);
  }
  assert.ok(form.includes('href="' + pagePath(lang, 'legal') + '"'));
  for (const { company, lines } of contactOffices) {
    assert.ok(html.includes(company), company);
    assert.ok(html.includes(lines[0]), lines[0]);
  }
  assert.deepEqual([...new Set([...html.matchAll(/mailto:([^"?]+)/g)].map(m=>m[1]))],[email]);
  assert.equal((html.match(/class="frame /g)||[]).length,5);
  assert.equal((html.match(/class="clock"/g)||[]).length,4);
  assert.equal((html.match(/class="location"/g)||[]).length,4);
  for(const [,id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes('id="'+id+'"'),id);
  for(const [,file] of html.matchAll(/src="(\/[^"]+)"/g)) assert.ok(existsSync('dist'+file),file);
  console.log('OK',lang,route);

  const legalRoute = pagePath(lang, 'legal');
  const notice = readFileSync('dist' + legalRoute + 'index.html', 'utf8');
  const t = translate(lang);
  assert.equal((html.match(/<article class="project" /g) || []).length, projects.length);
  const partners = html.match(/<section\b[^>]*id="partenaires"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(partners?.includes('href="https://www.eonovastudios.com/"') && partners.includes('EON NOVA Studios'));
  assert.doesNotMatch(html.replace(partners, ''), /eon.?nova/i);
  assert.equal((html.match(/<a class="link" data-project-link /g) || []).length, projects.filter(project => project.available !== false).length);
  assert.ok(html.includes('id="project-search"') && html.includes(t(portfolioCopy.search)));
  assert.equal((html.match(/<button type="button" data-filter="/g) || []).length, Object.keys(industries).length + 1);
  for (const page of [html, notice]) {
    assert.ok(page.includes('href="https://www.facebook.com/o7digital"'), 'Facebook');
    assert.ok(page.includes('href="https://www.linkedin.com/company/o7digital/"'), 'LinkedIn');
    assert.ok(page.includes('data-gtm-id="GTM-PH3TZ7HL"'));
    assert.ok(page.includes('aria-controls="analytics-consent"'));
    assert.doesNotMatch(page, /<(?:script|iframe)\b[^>]*src="https:\/\/www\.googletagmanager\.com\//);
  }
  const widgetRoute = '/olivia-widget/' + lang + '/';
  const widget = readFileSync('dist' + widgetRoute + 'index.html', 'utf8');
  assert.ok(html.includes('data-widget-url="' + widgetRoute + '"'));
  assert.ok(widget.includes('<html lang="' + lang + '"') && widget.includes(t(olivia.welcome)));
  assert.ok(widget.includes('href="' + legalRoute + '"'));
  assert.ok(html.includes('href="' + legalRoute + '">' + t(legal.link)));
  assert.ok(notice.includes('<html lang="' + lang + '"'));
  assert.equal(notice.match(/<h1\b[^>]*>([^<]+)<\/h1>/)?.[1], t(legal.title));
  const policy = notice.match(/<article\b[^>]*class="wrap legal"[^>]*>([\s\S]*?)<\/article>/)?.[1];
  assert.ok(policy, 'Legal policy article');
  assert.deepEqual([...policy.matchAll(/<h2\b[^>]*>(\d+)\.\s/g)].map(match => match[1]),
    ['1', '2', '3', '4', '5', '6', '7', '8']);
  assert.deepEqual([...policy.matchAll(/<h3\b[^>]*>(\d+\.\d+)\.\s/g)].map(match => match[1]),
    ['1.1', '1.2', '1.3', '6.1', '6.2', '6.3', '6.4', '6.5', '6.6', '6.7', '6.8']);
  assert.ok(notice.includes('rel="canonical" href="https://www.o7digitalgroup.com' + legalRoute + '"'));
  assert.ok(notice.includes('noindex,nofollow'));
  assert.ok(notice.includes(legalIdentity.siret) && notice.includes(legalIdentity.publisher));
  assert.ok(notice.includes('href="' + route + '#presence"'));
  assert.ok(notice.includes('href="' + route + '#contact"'));
  assert.ok(notice.includes(formspreePrivacyUrl));
  for (const otherLang of languages) {
    assert.ok(notice.includes('hreflang="' + otherLang + '" href="https://www.o7digitalgroup.com' + pagePath(otherLang, 'legal') + '"'));
  }
  assert.deepEqual([...new Set([...notice.matchAll(/mailto:([^"?]+)/g)].map(m => m[1]))], [email]);
  console.log('OK', lang, legalRoute);
}
console.log('San Diego · PST / PDT OK');
