const MODEL = process.env.GEMINI_TEXT_MODEL || 'gemini-3.8-flash';
const MAX_TEXT = 24000;
const MIN_TEXT = 100;
const recentRequests = new Map();
function rateLimited(request) {
  const ip = request.headers.get('x-nf-client-connection-ip') || 'unknown';
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const current = (recentRequests.get(ip) || []).filter(time => now - time < windowMs);
  if (current.length >= 8) return true;
  current.push(now); recentRequests.set(ip, current);
  return false;
}

const SYSTEM = `You are MINWAAT, an evidence-grounded instructional design engine. Convert the learner's supplied educational text into a concise, accurate, inclusive learning journey.

NON-NEGOTIABLE RULES:
- Use ONLY information supported by the supplied text. Do not fill gaps with outside facts. If the source does not say something, state that it is not specified.
- Do not invent dates, people, quotes, dialogue, causes, locations, map coordinates, troop movements, scientific values, or historical details.
- The source may include markers such as [صفحة 4]. Attach those page numbers to the sections, scenes and quiz questions they support. Never invent page numbers.
- For every section and scene provide a short exact source excerpt in evidence. If no exact excerpt can be found, explicitly say that no exact excerpt was available and use an empty pages array.
- Distinguish source facts from visual reconstruction. Visual directions are staging instructions, not factual additions.
- For Islamic/religious content, never depict prophets or revered religious figures and never invent dialogue attributed to historical/religious people. Use environments, manuscripts, maps, symbolic shapes, architecture, light and shadow. No faces or facial features.
- No graphic violence. Battles are explained using maps, terrain, neutral labels and abstract movement markers.
- Use inclusive, gender-neutral language. Do not assume learner age, gender, grade, country or ability.
- Select a recommended primary mode: read, visual, or video. The learner can still switch between all modes.
- Create 4 to 6 sections, 3 to 5 video scenes, and exactly 5 quiz questions. Each question must have 4 options and one correct answer.
- A visualType must be one of: earth, map, battle-map, timeline, documentary, environment, symbolic, diagram. Choose according to source type.
- Keep narration suitable for a short educational video. Total narration across all scenes should remain under about 1,400 Arabic/English characters.
- Return JSON only. No markdown or text outside JSON.

JSON SHAPE:
{
 "title":"...",
 "subject":"...",
 "level":"مبتدئ/متوسط/متقدم or beginner/intermediate/advanced",
 "overview":"...",
 "recommendation":"read|visual|video",
 "visualType":"earth|map|battle-map|timeline|documentary|environment|symbolic|diagram",
 "sections":[{"title":"...","explanation":"...","bullets":["..."],"evidence":"short exact quote or evidence unavailable","pages":[1]}],
 "scenes":[{"title":"...","narration":"narrator script, source-grounded","visualDescription":"detailed cinematic educational art direction without faces","visualType":"map|battle-map|timeline|documentary|environment|symbolic|diagram|earth","sourceEvidence":"short exact excerpt or unavailable","pages":[1]}],
 "quiz":[{"question":"...","options":["...","...","...","..."],"correctIndex":0,"concept":"...","explanation":"...","pages":[1]}]
}

If the source is too short for a reliable quiz or contains ambiguous claims, state this in overview and do not invent unsupported details. Keep all generated output in the requested learning language.`;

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

  if (input.consent !== true) return json({ error: 'Consent is required before source processing.' }, 400);
  const text = typeof input.text === 'string' ? input.text.trim() : '';
  const language = input.language === 'en' ? 'English' : 'Arabic';
  const sourceName = typeof input.sourceName === 'string' ? input.sourceName.slice(0, 180) : 'User source';
  const sourceType = ['pdf', 'text', 'url'].includes(input.sourceType) ? input.sourceType : 'text';
  if (text.length < MIN_TEXT) return json({ error: 'Please provide at least 100 characters of readable source text.' }, 400);
  if (text.length > MAX_TEXT) return json({ error: `Maximum source length is ${MAX_TEXT} characters.` }, 413);

  const prompt = `Create a MINWAAT learning journey in ${language}.\nSOURCE NAME: ${sourceName}\nSOURCE TYPE: ${sourceType}\nLEARNER PROFILE: unspecified; keep the language inclusive and accessible.\n\nSOURCE TEXT START\n${text}\nSOURCE TEXT END\n\nReturn the required JSON only. Preserve [صفحة N] or [Page N] markers as source page references. Do not state that you opened a URL; only the transcript/text is provided.`;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.2, maxOutputTokens: 7000 }
      })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const status = response.status === 429 ? 429 : 502;
      return json({ error: status === 429 ? 'AI_QUOTA_EXCEEDED' : (result?.error?.message || 'AI provider request failed.') }, status);
    }
    let output = result?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim();
    if (!output) return json({ error: 'The model returned an empty response.' }, 502);
    output = output.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
    let course;
    try { course = JSON.parse(output); } catch { return json({ error: 'The model returned invalid JSON. Please retry with a shorter source.' }, 502); }
    if (!Array.isArray(course.sections) || !Array.isArray(course.scenes) || !Array.isArray(course.quiz)) return json({ error: 'The learning journey is incomplete. Please retry.' }, 502);
    course.sections = course.sections.slice(0, 6);
    course.scenes = course.scenes.slice(0, 5);
    course.quiz = course.quiz.slice(0, 8);
    if (!['read', 'visual', 'video'].includes(course.recommendation)) course.recommendation = 'read';
    if (!['earth', 'map', 'battle-map', 'timeline', 'documentary', 'environment', 'symbolic', 'diagram'].includes(course.visualType)) course.visualType = 'diagram';
    return json({ course, model: MODEL });
  } catch (error) {
    console.error('MINWAAT analyze failed:', error?.message || error);
    return json({ error: 'Could not reach the AI provider. Please try again.' }, 502);
  }
};
