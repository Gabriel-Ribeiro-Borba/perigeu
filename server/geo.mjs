import { readFileSync } from 'node:fs';
import { makeGeo } from '../public/js/core/geo.js';
const { list } = JSON.parse(readFileSync(new URL('../public/data/countries.json', import.meta.url)));
export const COUNTRIES = Object.fromEntries(list.map(c => [c.id, c]));
export const countriesIn = makeGeo(list);
