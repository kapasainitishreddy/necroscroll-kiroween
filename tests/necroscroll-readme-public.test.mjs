import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
const root = new URL('../necroscroll/', import.meta.url);
const md = readFileSync(new URL('README.md', root), 'utf8');
test('README has no dated progress log or internal status wording', () => {
  assert.ok(!/\b(November|December)\s+\d{1,2}\b/.test(md));
  assert.ok(!/Private functional story prototype|Unfinished:|Next:|not submitted|Competition status/i.test(md));
});
test('README names no AI vendor or model', () => {
  assert.ok(!/openai|anthropic|claude|gpt|gemini|firefly|adobe|midjourney|dall-?e/i.test(md));
});
test('README has the sections a visitor needs', () => {
  for (const h of ['## The experience', '## Play the chapter', '## Honest limits', '## Reader features', '## Tests', '## Credits and licenses']) assert.ok(md.includes(h), h);
});
test('the artwork count in the README matches the shipped files', () => {
  const imgs = readdirSync(new URL('assets/', root)).filter(f => /^chapter\d-\d+\.png$/.test(f));
  assert.equal(imgs.length, 7);
  assert.ok(/Seven original AI-assisted illustrations/.test(md));
});
test('every scene image the app asks for exists', async () => {
  const { scenes } = await import('../necroscroll/story.js');
  let n = 0;
  for (const [id, sc] of Object.entries(scenes)) {
    if (sc.image === undefined) continue;
    n++;
    const file = `assets/chapter${sc.chapter === 1 ? 1 : 2}-${sc.image}.png`;
    assert.ok(existsSync(new URL(file, root)), `${id} needs ${file}`);
  }
  assert.ok(n > 10);
});
