// The table of rows (ROW_FS, WATER_ROWS) must carry every value of the slice that the water's shader reads: one that is missing is undefined there, and on some devices only a slightly wrong picture shows it.
import { test } from 'node:test'; import assert from 'node:assert'; import { ROW_FS, WATER_ROWS } from '../src/shaders.js';
const fields = (t, name) => t.match(new RegExp(`struct ${name}\\{([^}]*)\\}`))[1].split(';').filter(Boolean).flatMap(d => d.trim().replace(/^\w+\s+/, '').split(',').map(x => [d.trim().split(/\s/)[0], x.trim()]));
test('every field of a slice goes into the table and comes out again', () => {
  const put = ROW_FS.slice(ROW_FS.indexOf('uniform int uRow;')), got = WATER_ROWS.slice(WATER_ROWS.indexOf('Row readRow('), WATER_ROWS.indexOf('return r;}', WATER_ROWS.indexOf('Row readRow(')));
  assert.doesNotMatch(WATER_ROWS.slice(WATER_ROWS.indexOf('void main()')), /\bj\.fall\b|\bbehind\(/, 'only the torn rim asks how fast the lip falls, and it works the slice out itself'); for (const [, k] of fields(ROW_FS, 'J')) if (k !== 'fall') { assert.match(put, new RegExp(`\\bj\\.${k}\\b`), `j.${k} is not stored`); assert.match(got, new RegExp(`\\bj\\.${k}=`), `j.${k} is not read`); }
  for (const [type, k] of fields(ROW_FS, 'Row')) if (type !== 'J') { assert.match(put, new RegExp(`\\br\\.${k}\\b`), `r.${k} is not stored`); assert.match(got, new RegExp(`\\br\\.${k}=`), `r.${k} is not read`); }
  for (const [, k] of fields(ROW_FS, 'Prev')) assert.match(got, new RegExp(`prevClock\\.${k}=`), `prevClock.${k} is not read`);
});
