// What the thumb does at Expert, the other half of the ways of steering: thumb-bench.mjs
import { LAWS } from '../../src/ride/laws.js'; import { promises } from './thumb-bench.mjs';
promises(LAWS.slice(LAWS.length >> 1));
