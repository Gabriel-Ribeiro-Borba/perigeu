import { loadSlot, latestSlot, slotName, slotTime } from './gdelt.mjs';
const Q = 9e5;
/** Lista de arquivos a baixar: tudo nas últimas `full` horas, de hora em hora até 72 h, e `perDay` por dia até 60 dias. */
export function plan(endMs, { full = 24, hourly = 72, perDay = 4, days = 60 } = {}) {
  const out = []; const end = Math.floor(endMs / Q) * Q;
  for (let t = end; t > end - full * 36e5; t -= Q) out.push(t);
  for (let t = Math.floor((end - full * 36e5) / 36e5) * 36e5; t > end - hourly * 36e5; t -= 36e5) out.push(t);
  const d0 = Math.floor((end - hourly * 36e5) / 864e5);
  for (let d = 0; d < days - hourly / 24; d++) for (let k = 0; k < perDay; k++) out.push((d0 - d) * 864e5 + Math.round((k + .5) * 24 / perDay) * 36e5);
  return [...new Set(out)];
}
export async function backfill(store, opts = {}, log = () => {}) {
  const jobs = [];
  for (const tr of [false, true]) { const s = await latestSlot(tr); for (const t of plan(slotTime(s), opts)) { const n = slotName(t); if (!store.slots.has(n + (tr ? 'b' : 'a'))) jobs.push([t, n, tr]); } }
  jobs.sort((a, b) => b[0] - a[0]); if (opts.max) jobs.length = Math.min(jobs.length, opts.max); let done = 0, next = 0; const conc = opts.concurrency || 4;
  await Promise.all(Array.from({ length: conc }, async () => {
    while (next < jobs.length) {
      const [t, n, tr] = jobs[next++];
      try { const r = await loadSlot(n, tr); if (r) store.ingest(n, tr ? 'b' : 'a', t, r); } catch (e) { log(`falhou ${n}: ${e.message}`); }
      if (++done % 40 === 0) { store.prune(); log(`${done}/${jobs.length} arquivos, ${store.items.size} notícias`); }
    }
  }));
  store.prune(); store.save(); return done;
}
/** Busca só o que é novo desde a última vez. Devolve as notícias inéditas. */
export async function refresh(store) {
  const fresh = [];
  for (const tr of [false, true]) {
    const s = await latestSlot(tr), end = slotTime(s);
    for (let t = end - 3 * Q; t <= end; t += Q) { const n = slotName(t), k = tr ? 'b' : 'a'; if (store.slots.has(n + k)) continue; const r = await loadSlot(n, tr).catch(() => null); if (r) fresh.push(...store.ingest(n, k, t, r)); }
  }
  return fresh;
}
