import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const root = new URL('../', import.meta.url);
const source = readFileSync(new URL('assets/site-analytics.js', root), 'utf8');
const configuration = readFileSync(new URL('assets/site-config.js', root), 'utf8');
function fixture(id = '', path = '/neko-song-studio/cat-game/index.html') {
  const scripts = [], handlers = {};
  const document = {
    referrer: 'https://example.test/private/person@example.test?email=person@example.test', readyState: 'loading',
    head: { append(script) { scripts.push(script); } }, createElement() { return {}; },
    addEventListener(name, callback) { (handlers[name] ||= []).push(callback); }
  };
  const context = vm.createContext({ document, location: new URL('https://kohei-nakama.github.io' + path + '?email=person@example.test&utm_source=x&utm_content=score50#private'), URL, URLSearchParams });
  context.window = context;vm.runInContext(configuration, context);context.NEKO_SITE_CONFIG.analytics.measurementId = id;
  vm.runInContext(source, context);return { context, scripts, handlers };
}
for (const id of ['', 'G-XXXXXXXXXX', 'G-0000000000', 'invalid']) {
  const {context, scripts} = fixture(id);assert.equal(context.NekoAnalytics.enabled, false);assert.equal(scripts.length, 0);
  assert.equal(context.NekoAnalytics.track('cat_game_start', {mode:'easy'}), false);assert.equal(context.dataLayer, undefined);
}
const {context, scripts, handlers} = fixture('G-TEST123456');
const events = () => context.dataLayer.filter(e => e[0] === 'event');
assert.equal(scripts.length, 1);assert.equal(events().filter(e => e[1] === 'page_view').length, 1);
vm.runInContext(source, context);assert.equal(scripts.length, 1);assert.equal(handlers.click.length, 1);
context.NekoAnalytics.track('cat_game_end', {mode:'normal',score:100,best:200,result:'time_up',email:'person@example.test',requestId:'PRIVATE',memory:'PRIVATE'});
assert.deepEqual(Object.keys(events().at(-1)[2]).sort(), ['best','mode','page_location','page_referrer','page_title','result','score','source_page']);
assert.equal(events().at(-1)[2].page_referrer,'https://example.test');
assert.ok(!JSON.stringify(context.dataLayer).includes('person@example.test'));assert.ok(!JSON.stringify(context.dataLayer).includes('PRIVATE'));
assert.ok(events().at(-1)[2].page_location.includes('utm_source=x'));assert.ok(!events().at(-1)[2].page_location.includes('#'));
const before=events().length;context.NekoAnalytics.track('purchase',{email:'person@example.test'});assert.equal(events().length,before);
context.NekoAnalytics.track('cat_game_youtube_click',{recommended_song:'person@example.test',song_id:'bad',position:'email@example.test'});
assert.equal(events().at(-1)[2].recommended_song,undefined);assert.equal(events().at(-1)[2].position,undefined);
context.gtag=undefined;assert.equal(context.NekoAnalytics.track('cat_game_start',{mode:'easy'}),false);
context.gtag=()=>{throw Error('blocked')};assert.equal(context.NekoAnalytics.track('cat_game_start',{mode:'easy'}),false);
for(const name of ['assets/site-config.js','assets/site-analytics.js','assets/original-song-form.js','script.js'])new vm.Script(readFileSync(new URL(name,root),'utf8'));
for(const name of ['index.html','cat-game/index.html','original-song-form.html']) {
  const html=readFileSync(new URL(name,root),'utf8');
  assert.ok(!html.includes('G-XXXXXXXXXX'));
  for(const match of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    if(match[1].includes('application/ld+json'))JSON.parse(match[2]);else new vm.Script(match[2]);
  }
}
const home=readFileSync(new URL('index.html',root),'utf8');
assert.ok(home.indexOf('id="game-entry-title"')<home.indexOf('id="original-song"'));
for(const price of ['2,980円（税込）','4,980円（税込）','5,000円','8,000円'])assert.ok(home.includes(price));
console.log('PASS: analytics disabled/invalid IDs, one tag/page-view, allowlisted events, PII filtering, missing/blocked gtag, syntax and preserved offers.');
