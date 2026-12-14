import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { midSide, gainQ12 } from '../src/lib/dsp/ReferenceDsp.js';
const vectors=JSON.parse(await readFile(new URL('../backend/golden_vectors.json',import.meta.url),'utf8'));
const ms=vectors.mid_side;
assert.deepEqual(midSide(ms.left,ms.right),ms.expected);
for(const key of ['gain_half','gain_double_saturated']){
  const v=vectors[key];
  assert.deepEqual(gainQ12(v.input,v.gain_q12),v.expected);
}
console.log('JavaScript golden vectors: PASS');