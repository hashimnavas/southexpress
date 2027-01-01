// Records the sounds of the Grade 1 game with the free Gemini voices, many words in one recording. Runs in GitHub (.github/workflows/grade1-sounds.yml).
// node tools/grade1/record.mjs <folder> [most recordings] [voice models]: skips the sounds that are already in the folder.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { asWav, seconds, VOICES } from '../../scripts/lib/radio.mjs';
import { ITEMS, SAY } from '../../static/grade1/items.js';
const [dir, most = '4', models = ''] = process.argv.slice(2), key = process.env.GEMINI_API_KEY, API = 'https://generativelanguage.googleapis.com/v1beta/models/';
const all = Object.values(ITEMS), cut = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));
const end = (s) => (/[.!?؟]$/.test(s) ? s : `${s}.`);
// Everything that is in none of the recordings of the folder yet, up to 18 sounds a time, each kind by itself.
export function groups(dir) {
  const files = dir && existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')) : [], done = new Set(files.flatMap((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')).list.map(([id]) => id)));
  const kinds = { mlletters: all.filter((x) => x.kind === 'letter' && x.l === 'ml'), ml: all.filter((x) => x.kind === 'word' && x.l === 'ml'), arletters: all.filter((x) => x.kind === 'letter' && x.l === 'ar'), ar: all.filter((x) => x.kind === 'word' && x.l === 'ar'), say: Object.entries(SAY).map(([k, t]) => ({ id: `say-${k}`, t })) }, free = (k) => { let i = 1; while (files.includes(`${k}-${i}.json`)) i++; return i; };
  return Object.entries(kinds).flatMap(([k, list]) => cut(list.filter((x) => !done.has(x.id)), 18).map((g, i) => [`${k}-${free(k) + i}`, g.map((x) => [x.id, x.voice || x.t])]));
}
async function speak(text, model) {
  const old = model.includes('3.1');
  const r = await fetch(`${API}${model}:generateContent`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, signal: AbortSignal.timeout(240000),
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text, ...(old ? {} : { speech_metadata: { style: 'warm, clear teacher speaking slowly to a six year old' } }) }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: old ? { prebuiltVoiceConfig: { voiceName: 'Sulafat' } } : { voice: 'Sulafat' } } } }),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${(await r.text()).replace(/\s+/g, ' ').slice(0, 300)}`);
  const parts = ((await r.json()).candidates?.[0]?.content?.parts || []).map((p) => p.inlineData).filter((d) => d?.data);
  if (!parts.length) throw new Error('no sound');
  return asWav(Buffer.concat(parts.map((d) => Buffer.from(d.data, 'base64'))), parts[0].mimeType);
}
// A second opinion: another model writes down what it hears, with the times.
async function hear(wav) {
  for (const model of ['gemini-3.5-flash', 'gemini-3-flash-preview', 'gemini-flash-latest']) try {
    const r = await fetch(`${API}${model}:generateContent`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, signal: AbortSignal.timeout(150000),
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ inlineData: { mimeType: 'audio/wav', data: wav.toString('base64') } }, { text: 'Write down every separate word, letter or phrase you hear, in order, in its own script (Malayalam, Arabic or English). Write exactly what is said, mistakes included. Give the start time in seconds.' }] }], generationConfig: { temperature: 0, responseMimeType: 'application/json', responseSchema: { type: 'ARRAY', items: { type: 'OBJECT', properties: { start: { type: 'NUMBER' }, heard: { type: 'STRING' } }, required: ['start', 'heard'] } } } }),
    });
    if (!r.ok) { console.log(`  ${model}: HTTP ${r.status}`); continue; }
    return { model, heard: JSON.parse((await r.json()).candidates[0].content.parts.map((p) => p.text || '').join('')) };
  } catch (e) { console.log(`  ${model}: ${e.message.slice(0, 120)}`); }
  return null;
}
if (dir) {
  mkdirSync(dir, { recursive: true });
  let left = Number(most); const voices = models ? models.split(',') : [...VOICES].reverse();
  for (const [name, list] of groups(dir)) {
    const file = join(dir, `${name}.wav`);
    if (existsSync(file) || !left) continue;
    for (const model of voices) try {
      const wav = await speak(list.map(([, t]) => end(t)).join('\n<long pause>\n'), model); left--;
      writeFileSync(file, wav); writeFileSync(join(dir, `${name}.json`), JSON.stringify({ model, sec: seconds(wav), list, check: await hear(wav) }, null, 1));
      console.log(`${name}: ${list.length} sounds, ${Math.round(seconds(wav))} seconds by ${model}`); break;
    } catch (e) { console.log(`  ${name}, ${model}: ${e.message}`); }
  }
}
