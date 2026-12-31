// The radio on the table: today's five front stories read aloud in Malayalam by a free Gemini voice, once for each set of stories.
import { createHash } from 'node:crypto';
const API = 'https://generativelanguage.googleapis.com/v1beta/models/';
// Each model has its own small daily free limit, so the next one takes over when one is used up.
export const VOICES = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts', 'gemini-3.1-flash-tts-preview'];
const NTH = ['ഒന്നാമത്തെ വാർത്ത', 'രണ്ടാമത്തെ വാർത്ത', 'മൂന്നാമത്തെ വാർത്ത', 'നാലാമത്തെ വാർത്ത', 'അഞ്ചാമത്തെ വാർത്ത'];
const end = (s) => (/[.!?…]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);
export const script = (list) => ['നമസ്കാരം. സൗത്ത് എക്സ്പ്രസ്സ് റേഡിയോ. പ്രധാന വാർത്തകൾ.', ...list.map((s, i) => `${NTH[i]}. ${end(s.title)} ${end(s.say)}`), 'വാർത്തകൾ അവസാനിച്ചു. നന്ദി, നമസ്കാരം.'].join('\n\n');
// The sponsor is a recording of its own, played before the news: one for a whole booking, so the news never needs a new one.
export const adLine = (name) => `പരസ്യം. ഈ റേഡിയോ വാർത്ത നിങ്ങളിലെത്തിക്കുന്നത്, ${end(name)}`;
export const adFile = (say) => `/radio/ad-${createHash('sha1').update(say).digest('hex').slice(0, 12)}.mp3`;
export const keyOf = (list) => createHash('sha1').update(list.map((s) => `${s.title}|${s.say}`).sort().join('\n')).digest('hex').slice(0, 12);

// Seconds of sound in a WAV file, or 0 when it is not the kind we asked for.
export function seconds(wav) {
  if (wav.length < 45 || wav.toString('latin1', 0, 4) !== 'RIFF' || wav.toString('latin1', 8, 12) !== 'WAVE') return 0;
  return (wav.length - 44) / wav.readUInt32LE(28);
}
// Raw sound gets a WAV header; a finished WAV stays as it is.
export function asWav(data, mime = '') {
  if (data.toString('latin1', 0, 4) === 'RIFF') return data;
  const rate = Number(mime.match(/rate=(\d+)/)?.[1] || 24000), h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}
// A reading that is far too short was cut off; one that is far too long has wandered from the text.
export const sane = (sec, text) => sec > text.length / 24 && sec < text.length / 6;

export async function speak(text, key, { fetcher = fetch, voices = VOICES, log = console.log } = {}) {
  for (const model of voices) {
    try {
      const r = await fetcher(`${API}${model}:generateContent`, {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, signal: AbortSignal.timeout(150000),
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text, ...(model.includes('3.1') ? {} : { speech_metadata: { style: 'calm, clear radio news reader' } }) }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: model.includes('3.1') ? { prebuiltVoiceConfig: { voiceName: 'Charon' } } : { voice: 'Charon' } } } }),
      });
      if (!r.ok) { log(`  ${model}: HTTP ${r.status} ${(await r.text()).replace(/\s+/g, ' ').slice(0, 200)}`); continue; }
      const parts = ((await r.json()).candidates?.[0]?.content?.parts || []).map((p) => p.inlineData).filter((d) => d?.data);
      if (!parts.length) { log(`  ${model}: no sound`); continue; }
      const wav = asWav(Buffer.concat(parts.map((d) => Buffer.from(d.data, 'base64'))), parts[0].mimeType), sec = seconds(wav);
      if (!sane(sec, text)) { log(`  ${model}: ${Math.round(sec)} seconds for ${text.length} letters, not used`); continue; }
      return { wav, sec: Math.round(sec), model };
    } catch (e) { log(`  ${model}: ${e.name}: ${e.message.slice(0, 120)}`); }
  }
  return null;
}
// The reading that is online now can stay when every story in it is still on the site and it is not old.
export const stillGood = (old, exists, now = Date.now()) => /^\/radio\/[0-9a-f]{12}\.mp3$/.test(old?.file || '') && Array.isArray(old.list) && old.list.length > 0 && now - Date.parse(old.at) < 12 * 36e5 && old.list.every((s) => exists(s.path));

// The sound of tuning in: a second of hiss and a falling whistle that open the bulletin. Then the voice, evened out to one loudness.
export function broadcast(wav) {
  const rate = wav.readUInt32LE(24), n = Math.round(rate * 1.1), voice = new Int16Array(wav.buffer.slice(wav.byteOffset + 44, wav.byteOffset + 44 + ((wav.length - 44) >> 1) * 2));
  const out = new Int16Array(n + voice.length); let seed = 7, low = 0, turn = 0, top = 1;
  for (let i = 0; i < n; i++) {
    const t = i / n; seed = (seed * 16807) % 2147483647; low += ((seed / 1073741823.5 - 1) - low) * 0.45;
    turn += 2 * Math.PI * (1900 - 1500 * t + 260 * Math.sin(t * 19)) / rate;
    out[i] = 32767 * Math.min(1, t * 12) * Math.min(1, (1 - t) * 5) * (low * 0.16 * (0.6 + 0.4 * Math.sin(t * 40)) + 0.035 * Math.sin(turn) * (1 - t));
  }
  for (const v of voice) top = Math.max(top, Math.abs(v));
  const k = Math.min(4, 30000 / top);
  for (let i = 0; i < voice.length; i++) out[n + i] = voice[i] * k;
  return asWav(Buffer.from(out.buffer), `rate=${rate}`);
}

// ---------- on the page. Everything stays hidden until static/radio.js knows that there is something to hear.
const SET = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.2 7L17.5 2.8l-.7-1.700L3.900 6.400C2.800 6.800 2 7.900 2 9v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2zM7.500 18.500a3.500 3.500 0 110-7 3.500 3.500 0 010 7zM20 12.500h-7V9.500h7z"/></svg>';
// The sponsor's name is cut into the radio like a brand (static/paper.js).
export const radioKey = (shop = '') => `<button type="button" class="radio" data-radio aria-pressed="false" aria-label="റേഡിയോ: പ്രധാന വാർത്തകൾ കേൾക്കാം"${shop} hidden><span>വാർത്ത കേൾക്കാം</span></button>`;
export const radioTool = `<button type="button" class="tune" data-radio aria-pressed="false" aria-label="റേഡിയോ വാർത്ത കേൾക്കാം" hidden>${SET}</button>`;
export const radioIndex = '<button type="button" class="toradio" data-radio aria-pressed="false" hidden>റേഡിയോ</button>';
export const onAir = (ad) => `<aside class="onair" aria-label="റേഡിയോ വാർത്ത" hidden><header><b>റേഡിയോ വാർത്ത</b><small></small><button type="button" class="shut" aria-label="റേഡിയോ നിർത്തി അടയ്ക്കുക"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></header><div class="line"><button type="button" class="hold" aria-label="നിർത്തുക"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="a" d="M7 5h4v14H7zM13 5h4v14h-4z"/><path class="b" d="M8 5l12 7-12 7z"/></svg></button><progress max="1" value="0" aria-label="എത്ര കേട്ടു"></progress></div>${ad}<p class="fail" role="status"></p><details><summary>ഇന്നത്തെ വാർത്തകൾ <span class="by">AI ശബ്ദം</span></summary><ol></ol></details></aside>`;
