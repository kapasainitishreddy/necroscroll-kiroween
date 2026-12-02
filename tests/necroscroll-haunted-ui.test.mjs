import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';
const app=readFileSync(new URL('../necroscroll/app.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../necroscroll/polish.css',import.meta.url),'utf8');
test('haunted UI is driven by story state, not decoration',()=>{
 assert.match(app,/document\.body\.dataset\.haunt=kitchenStatus\(state\)/);
 assert.match(app,/document\.body\.dataset\.light=state\.energy<=1/);
 for(const sel of ['data-haunt="given"','data-haunt="reclaimed"','data-light="low"'])assert.ok(css.includes(sel),sel);
});
test('haunting animation respects reduced motion',()=>{
 const m=css.match(/@media\(prefers-reduced-motion:reduce\)\{body\[data-haunt="given"\][^}]*animation:none/);assert.ok(m);
});
test('candlelight vignette follows the pointer, shrinks with low light, never blocks input, off in reading mode and reduced motion',()=>{
 assert.match(app,/addEventListener\('pointermove'/);
 assert.match(css,/::after\{content:"";position:fixed;inset:0;pointer-events:none/);
 assert.match(css,/data-light="low"\]::after\{--r:26vmax\}/);
 assert.match(css,/body\.reading-mode\[data-product="necroscroll"\]::after\{display:none\}/);
});
test('the interface forgets a given memory in text and ledger, but keeps the price card',()=>{
 assert.match(app,/new MutationObserver\(forget\)/);
 assert.match(app,/closest\('\.memory-card,\.forgotten'\)/);
 assert.match(app,/document\.body\.dataset\.haunt!=='given'/);
 assert.ok(css.includes('.forgotten{'));
});
test('state cues exist, are registered, and play only on a change of state',()=>{
 for(const f of ['memory-gone','light-low','memory-return'])assert.ok(existsSync(new URL('../necroscroll/assets/audio/'+f+'.ogg',import.meta.url)),f);
 assert.match(app,/memoryGone:'assets\/audio\/memory-gone\.ogg'/);
 assert.match(app,/prevHaunt!==null&&h!==prevHaunt/);
 assert.match(app,/playCue\('lightLow'\)/);
});
