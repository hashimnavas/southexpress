// The radio on the table: today's five front stories read aloud in Malayalam by a free Gemini voice, once for each set of stories.
import { createHash } from 'node:crypto';
const API = 'https://generativelanguage.googleapis.com/v1beta/models/';
// Each model has its own small daily free limit, so the next one takes over when one is used up.
export const VOICES = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts', 'gemini-3.1-flash-tts-preview'];
const NTH = ['ഒന്നാമത്തെ വാർത്ത', 'രണ്ടാമത്തെ വാർത്ത', 'മൂന്നാമത്തെ വാർത്ത', 'നാലാമത്തെ വാർത്ത', 'അഞ്ചാമത്തെ വാർത്ത'];
const end = (s) => (/[.!?…]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);
export const script = (list) => ['നമസ്കാരം. സൗത്ത് എക്സ്പ്രസ്സ് റേഡിയോ. പ്രധാന വാർത്തകൾ.', ...list.map((s, i) => `${NTH[i]}. ${end(s.title)} ${end(s.say)}`), 'വാർത്തകൾ അവസാനിച്ചു. നന്ദി, നമസ്കാരം.'].join('\n\n');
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
