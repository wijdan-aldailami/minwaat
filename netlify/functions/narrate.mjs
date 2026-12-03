const TTS_MODEL = process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-lite-tts';
const TEXT_MODEL = process.env.GEMINI_TEXT_MODEL || 'gemini-3.8-flash';
const recentRequests = new Map();
function rateLimited(request) {
  const ip = request.headers.get('x-nf-client-connection-ip') || 'unknown';
  const now = Date.now(); const windowMs = 10 * 60 * 1000;
  const current = (recentRequests.get(ip) || []).filter(time => now - time < windowMs);
  if (current.length >= 8) return true; current.push(now); recentRequests.set(ip, current); return false;
}

async function translateNarration(text, sourceLanguage, targetLanguage, apiKey) {
  if (sourceLanguage === targetLanguage) return text;
  const targetName = targetLanguage === 'en' ? 'English' : 'Modern Standard Arabic';
  const sourceName = sourceLanguage === 'en' ? 'English' : 'Arabic';
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${TEXT_MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: `Translate the supplied educational narration from ${sourceName} into natural, clear ${targetName}. Preserve every factual detail, name, date, and sequence. Do not add, remove, summarize, or explain anything. Return only the translated narration text, with no labels or quotation marks.` }] },
      contents: [{ role: 'user', parts: [{ text }] }],
      generationConfig: { temperature: 0.1, maxOutputTokens: 1400 }
    })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result?.error?.message || 'Narration translation failed.');
  const translated = result?.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('').trim();
  if (!translated) throw new Error('The translation service returned empty text.');
  return translated;
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}

export default async (request) => {
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
  if (rateLimited(request)) return json({ error: 'Rate limit reached. Please wait a few minutes.' }, 429);
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return json({ error: 'AI_NOT_CONFIGURED' }, 503);
  let input;
  try { input = await request.json(); } catch { return json({ error: 'Invalid request body.' }, 400); }
  const text = typeof input.text === 'string' ? input.text.trim() : '';
  const languageCode = input.language === 'en' ? 'en' : 'ar';
  const language = languageCode === 'en' ? 'English' : 'Arabic';
  const sourceLanguage = input.sourceLanguage === 'en' ? 'en' : input.sourceLanguage === 'ar' ? 'ar' : languageCode;
  if (text.length < 30) return json({ error: 'Narration text is too short.' }, 400);
  if (text.length > 1000) return json({ error: 'Narration is too long for one video export. Shorten the lesson scenes.' }, 413);

  let narrationText = text;
  try { narrationText = await translateNarration(text, sourceLanguage, languageCode, apiKey); }
  catch (error) { return json({ error: error?.message || 'Could not translate narration to the selected language.' }, 502); }
  if (narrationText.length > 1400) return json({ error: 'Translated narration is too long. Shorten the lesson scenes.' }, 413);

  const style = language === 'Arabic'
    ? 'Clear, warm Modern Standard Arabic educational documentary narration. Measured pace, precise pronunciation, calm and engaging. Read the provided words verbatim; do not add information.'
    : 'Clear, warm English educational documentary narration. Measured pace, precise pronunciation, calm and engaging. Read the provided words verbatim; do not add information.';

  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        model: TTS_MODEL,
        input: [{ type: 'user_input', content: [{ type: 'text', text: narrationText, annotations: [{ type: 'speech_metadata', style }] }] }],
        response_format: { type: 'audio' },
        generation_config: { speech_config: [{ voice: 'Kore' }] }
      })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const status = response.status === 429 ? 429 : 502;
      return json({ error: status === 429 ? 'AI_QUOTA_EXCEEDED' : (result?.error?.message || 'TTS provider request failed.') }, status);
    }
    let audio = result?.output_audio?.data || null;
    let mime = result?.output_audio?.mime_type || 'audio/wav';
    if (!audio && Array.isArray(result?.steps)) {
      const blocks = result.steps.flatMap(step => Array.isArray(step.content) ? step.content : []);
      const last = blocks.filter(block => block.type === 'audio' && block.data).at(-1);
      if (last) { audio = last.data; mime = last.mime_type || last.mimeType || 'audio/wav'; }
    }
    if (!audio) return json({ error: 'The speech model returned no audio.' }, 502);
    // A 6 MB Netlify buffered response limit makes short narration safer and faster.
    if (audio.length > 5_500_000) return json({ error: 'Audio output is too large. Shorten the video narration.' }, 413);
    return json({ audioBase64: audio, mimeType: mime, model: TTS_MODEL, language: languageCode });
  } catch (error) {
    console.error('MINWAAT narration failed:', error?.message || error);
    return json({ error: 'Could not reach the speech provider. Please try again.' }, 502);
  }
};
