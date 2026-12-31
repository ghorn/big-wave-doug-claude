// Paddle in is offered only where he paddles: a card must say what is true
import test from 'node:test'; import assert from 'node:assert/strict'; import { places } from '../../src/play/places.js'; import { LIST, LISTED, ROWED } from '../../src/play/paddles.js'; import { NO_WAVE, NOT_YET, TOO_FAST } from '../../src/play/words.js';
test('where no wave is known that he can paddle into the card is shut, and no old list opens it', () => {
  const waves = places().filter(p => !p.open && p.use !== 'ditch').map(p => p.use); assert.ok(waves.length >= 10);
  for (const k of waves) if (!(k in LIST)) assert.ok(LISTED.includes(k), `${k} offers Paddle in without a wave for it`);
  for (const k of Object.keys(LIST)) assert.ok(ROWED.includes(k), `${k} has a list from which he does not paddle: it would open the card`);
  for (const k of LISTED) assert.ok(waves.includes(k), `${k} is no place`); for (const w of [NO_WAVE, NOT_YET, TOO_FAST]) assert.ok(w.length <= 40, w);
});
