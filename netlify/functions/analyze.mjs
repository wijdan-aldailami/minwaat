import https from 'node:https';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

const MODEL = 'gemini-3.8-flash';
const MAX_TEXT = 24000;
const MIN_TEXT = 100;
const MAX_OCR_PAGES_PER_REQUEST = 2;
const MAX_IMAGE_BASE64 = 1100000;
const recentRequests = new Map();

function rateLimited(request) {
  const ip = request.headers.get('x-nf-client-connection-ip') || 'unknown';
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const current = (recentRequests.get(ip) || []).filter(time => now - time < windowMs);

  if (current.length >= 30) return true;

  current.push(now);
  recentRequests.set(ip, current);
  return false;
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

const MAX_REMOTE_HTML_BYTES = 1500000;
const MAX_REDIRECTS = 3;
const FETCH_TIMEOUT_MS = 12000;

function ipv4Number(address) {
  if (isIP(address) !== 4) return null;
  return address.split('.').reduce((value, part) => (value * 256) + Number(part), 0);
}

function isPublicIPv4(address) {
  const value = ipv4Number(address);
  if (value === null) return false;
  const ranges = [
    ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10],
    ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
    ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24],
    ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24],
    ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]
  ];
  return !ranges.some(([network, bits]) => {
    const base = ipv4Number(network);
    const mask = (0xffffffff << (32 - bits)) >>> 0;
    return ((value >>> 0) & mask) === ((base >>> 0) & mask);
  });
}

async function resolvePublicIPv4(hostname) {
  const host = hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    isIP(host)
  ) throw new Error('Blocked destination.');

  const records = await lookup(host, { all: true, family: 4, verbatim: true });
  const addresses = [...new Set(records.map(record => record.address))];
  if (!addresses.length || addresses.some(address => !isPublicIPv4(address))) {
    throw new Error('Blocked destination.');
  }
  return addresses.map(address => ({ address, family: 4 }));
}

function requestPublicHtml(url, addresses) {
  return new Promise((resolve, reject) => {
    const selected = addresses[0];
    const req = https.request(url, {
      method: 'GET',
      headers: {
        'Accept': 'text/html,application/xhtml+xml;q=0.9',
        'Accept-Encoding': 'identity',
        'User-Agent': 'MINWAAT-Learning-Reader/1.0'
      },
      lookup: (_hostname, options, callback) => {
        if (options?.all) callback(null, addresses);
        else callback(null, selected.address, selected.family);
      },
      servername: url.hostname,
      timeout: FETCH_TIMEOUT_MS,
      maxHeaderSize: 16384
    }, response => {
      const status = response.statusCode || 0;
      const location = response.headers.location || '';
      if ([301, 302, 303, 307, 308].includes(status) && location) {
        response.resume();
        resolve({ status, location });
        return;
      }
      if (status !== 200) {
        response.resume();
        resolve({ status });
        return;
      }
      const contentType = String(response.headers['content-type'] || '').toLowerCase();
      const contentEncoding = String(response.headers['content-encoding'] || 'identity').toLowerCase();
      if (
        !(contentType.includes('text/html') || contentType.includes('application/xhtml+xml')) ||
        (contentEncoding !== 'identity' && contentEncoding !== '')
      ) {
        response.resume();
        resolve({ status, unsupported: true });
        return;
      }
      const chunks = [];
      let size = 0;
      response.setEncoding('utf8');
      response.on('data', chunk => {
        size += Buffer.byteLength(chunk, 'utf8');
        if (size > MAX_REMOTE_HTML_BYTES) {
          req.destroy(new Error('Page is too large.'));
          return;
        }
        chunks.push(chunk);
      });
      response.on('end', () => resolve({ status, html: chunks.join('') }));
      response.on('error', reject);
    });
    req.on('timeout', () => req.destroy(new Error('Page request timed out.')));
    req.on('error', reject);
    req.end();
  });
}

function decodeHtmlEntities(value) {
  const named = {
    amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
    ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“',
    rdquo: '”', hellip: '…', copy: '©', reg: '®'
  };
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
    if (entity[0] === '#') {
      const hex = entity[1]?.toLowerCase() === 'x';
      const number = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
      if (!Number.isFinite(number) || number < 0 || number > 0x10ffff) return '';
      try { return String.fromCodePoint(number); } catch { return ''; }
    }
    return named[entity.toLowerCase()] ?? match;
  });
}

function extractReadablePage(html, url) {
  const title = decodeHtmlEntities(
    html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || ''
  ).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);

  const description = (() => {
    const tags = [...html.matchAll(/<meta\b[^>]*>/gi)].map(match => match[0]);
    for (const tag of tags) {
      const label = tag.match(/\b(?:name|property)\s*=\s*["'](?:description|og:description)["']/i);
      const content = tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i);
      if (label && content) return decodeHtmlEntities(content[1]).trim();
    }
    return '';
  })();

  const focused = html.match(/<(?:article|main)\b[^>]*>([\s\S]*?)<\/(?:article|main)>/i)?.[1]
    || html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1]
    || html;
  const withoutNoise = focused
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|iframe|nav|footer|header|aside|form|button|template)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(br|hr)\b[^>]*>/gi, '\n')
    .replace(/<\/(p|div|section|article|h[1-6]|li|tr|blockquote)>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, ' ');
  const bodyText = decodeHtmlEntities(withoutNoise)
    .replace(/[\t\r ]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const text = [title, description, bodyText].filter(Boolean).join('\n\n').slice(0, MAX_TEXT);
  return { title: title || new URL(url).hostname, text };
}

async function fetchPublicPage(input) {
  if (input.consent !== true) {
    return json({ error: 'Consent is required before page retrieval.' }, 400);
  }
  let current;
  try {
    if (typeof input.url !== 'string' || input.url.length > 2048) throw new Error('Invalid URL.');
    current = new URL(input.url);
    if (
      current.protocol !== 'https:' ||
      current.username ||
      current.password ||
      (current.port && current.port !== '443')
    ) throw new Error('Only public HTTPS pages are supported.');
  } catch {
    return json({ error: 'Please provide a valid public HTTPS page.', code: 'URL_FETCH_FAILED' }, 400);
  }

  const isYouTube = host => host === 'youtu.be' || host === 'youtube.com' ||
    host.endsWith('.youtube.com') || host === 'youtube-nocookie.com' ||
    host.endsWith('.youtube-nocookie.com');
  if (isYouTube(current.hostname.toLowerCase())) {
    return json({
      error: 'A video transcript is required for this source.',
      code: 'URL_TRANSCRIPT_REQUIRED'
    }, 422);
  }

  try {
    for (let redirect = 0; redirect <= MAX_REDIRECTS; redirect++) {
      if (current.protocol !== 'https:' || current.username || current.password ||
          (current.port && current.port !== '443') || isYouTube(current.hostname.toLowerCase())) {
        if (isYouTube(current.hostname.toLowerCase())) {
          return json({ error: 'A video transcript is required.', code: 'URL_TRANSCRIPT_REQUIRED' }, 422);
        }
        return json({ error: 'Redirect destination is not supported.', code: 'URL_FETCH_FAILED' }, 422);
      }
      const addresses = await resolvePublicIPv4(current.hostname);
      const result = await requestPublicHtml(current, addresses);
      if (result.location) {
        if (redirect === MAX_REDIRECTS) throw new Error('Too many redirects.');
        current = new URL(result.location, current);
        continue;
      }
      if (result.unsupported) throw new Error('This link does not return a readable HTML page.');
      if (result.status !== 200 || typeof result.html !== 'string') {
        throw new Error('The page could not be opened (HTTP ' + result.status + ').');
      }
      const extracted = extractReadablePage(result.html, current.href);
      if (extracted.text.replace(/\s/g, '').length < MIN_TEXT) {
        throw new Error('The page did not contain enough readable text.');
      }
      return json({
        title: extracted.title,
        text: extracted.text,
        sourceUrl: current.href
      });
    }
  } catch (error) {
    console.error('MINWAAT public page extraction failed:', error?.message || error);
    return json({
      error: 'Could not extract readable text from this public page.',
      code: 'URL_FETCH_FAILED'
    }, 422);
  }
  return json({ error: 'Page retrieval failed.', code: 'URL_FETCH_FAILED' }, 422);
}

const FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.5-flash-lite';
const GEMINI_REQUEST_TIMEOUT_MS = 14000;

function bodyForGeminiModel(body, model) {
  if (!model.startsWith('gemini-3.5-')) return body;
  const generationConfig = { ...(body.generationConfig || {}) };
  if (String(generationConfig.responseMimeType || '').toLowerCase() === 'application/json') {
    delete generationConfig.responseMimeType;
    generationConfig.responseFormat = {
      text: { mimeType: 'APPLICATION_JSON' }
    };
  }
  return { ...body, generationConfig };
}

async function callGemini(body) {
  const models = [...new Set([MODEL, FALLBACK_MODEL].filter(Boolean))];
  let lastResult = {};
  let lastStatus = 502;
  let lastModel = models[0];
  let fallbackAttempted = false;
  const attempts = [];

  for (let modelIndex = 0; modelIndex < models.length; modelIndex++) {
    const model = models[modelIndex];
    const maxAttempts = modelIndex === 0 ? 1 : 2;
    if (modelIndex > 0) {
      fallbackAttempted = true;
      await wait(700);
    }

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': process.env.GEMINI_API_KEY
            },
            body: JSON.stringify(bodyForGeminiModel(body, model)),
            signal: AbortSignal.timeout(GEMINI_REQUEST_TIMEOUT_MS)
          }
        );

        lastStatus = response.status;
        lastModel = model;
        lastResult = await response.json().catch(() => ({}));
        attempts.push({ model, status: lastStatus });

        if (response.ok) {
          return {
            ok: true,
            status: response.status,
            result: lastResult,
            model,
            fallbackAttempted,
            attempts
          };
        }

        const providerMessage = String(lastResult?.error?.message || '');
        const invalidArgumentCanFallback = response.status === 400 &&
          /INVALID_ARGUMENT|unsupported|not supported|unknown field|generationconfig|responseformat|schema/i.test(
            providerMessage + ' ' + String(lastResult?.error?.status || '')
          );
        const retryable = [404, 429, 500, 502, 503, 504].includes(response.status) ||
          invalidArgumentCanFallback;
        if (!retryable) {
          return {
            ok: false, status: lastStatus, result: lastResult,
            model, fallbackAttempted, attempts
          };
        }

        if (attempt + 1 < maxAttempts) {
          await wait(1200);
        }
      } catch (error) {
        lastResult = {
          error: {
            message: error?.name === 'TimeoutError'
              ? 'Gemini request timed out.'
              : (error?.message || 'Network request failed.')
          }
        };
        lastStatus = error?.name === 'TimeoutError' ? 504 : 502;
        lastModel = model;
        attempts.push({ model, status: lastStatus, timeout: error?.name === 'TimeoutError' });

        if (attempt + 1 < maxAttempts) {
          await wait(1200);
        }
      }
    }
  }

  console.error('MINWAAT Gemini models exhausted:', JSON.stringify({
    attempts,
    lastError: lastResult?.error?.message || 'No provider error message'
  }));

  return {
    ok: false,
    status: lastStatus,
    result: lastResult,
    model: lastModel,
    fallbackAttempted,
    attempts
  };
}

function geminiError(result, status) {
  const message =
    result?.error?.message ||
    `Gemini API request failed (${status}).`;

  if (status === 429) {
    return {
      error: message,
      code: 'AI_RATE_LIMIT',
      retryable: true,
      providerStatus: status,
      fallbackAttempted: Boolean(result?.fallbackAttempted),
      modelsTried: Array.isArray(result?.attempts) ? [...new Set(result.attempts.map(item => item.model))] : []
    };
  }

  if (
    [500, 502, 503, 504].includes(status) ||
    /timed out|timeout|network request failed/i.test(message)
  ) {
    return {
      error: message,
      code: 'AI_TEMPORARILY_BUSY',
      retryable: true,
      providerStatus: status,
      fallbackAttempted: Boolean(result?.fallbackAttempted),
      modelsTried: Array.isArray(result?.attempts) ? [...new Set(result.attempts.map(item => item.model))] : []
    };
  }

  return {
    error: message,
    code: 'AI_PROVIDER_ERROR',
    providerStatus: status,
    retryable: false,
    fallbackAttempted: Boolean(result?.fallbackAttempted),
    modelsTried: Array.isArray(result?.attempts) ? [...new Set(result.attempts.map(item => item.model))] : []
  };
}

/* =====================================
   MINWAAT DOCUMENT READER / OCR
===================================== */

const OCR_SYSTEM = `
You are the document-reading component of MINWAAT.

Read the supplied page images carefully.
Pages may be Arabic, English, mixed-language,
photographed, scanned, skewed, or contain tables and diagrams.

For EACH supplied page:

1. Transcribe all legible text that is NOT already
included in the supplied native PDF text.

2. Preserve the original language, spelling,
numbers, dates, headings, paragraph order,
table relationships, captions, labels and footnotes.

3. If native PDF text is empty, transcribe
all readable text visible on the page.

4. Do not translate, summarize, correct,
or silently normalize the source text.

5. For tables, preserve the relationship
between headings and values.

6. For maps, figures, diagrams and illustrations,
write a concise visualNotes description limited
to what is visibly present and its visible labels.

7. Do not infer facts that are not shown.

8. If a word or number is unreadable,
mark it [غير مقروء] / [illegible].
Never guess.

9. Do not repeat text already provided
as native PDF text.

Return VALID JSON ONLY in this shape:

{
  "pages": [
    {
      "page": 1,
      "additionalText": "...",
      "visualNotes": "..."
    }
  ]
}

Return one result for every supplied page,
preserving its page number.

If there is no additional text or meaningful
visual content, use an empty string.
`;

async function extractPageImages(input) {

  if (input.consent !== true) {
    return json({
      error: 'Consent is required before document processing.'
    }, 400);
  }

  if (
    !Array.isArray(input.pages) ||
    input.pages.length < 1 ||
    input.pages.length > MAX_OCR_PAGES_PER_REQUEST
  ) {
    return json({
      error: `Send between 1 and ${MAX_OCR_PAGES_PER_REQUEST} PDF pages per extraction request.`
    }, 400);
  }

  const pages = [];
  const seen = new Set();

  for (const item of input.pages) {

    const page = Number(item?.page);

    const imageBase64 =
      typeof item?.imageBase64 === 'string'
        ? item.imageBase64
        : '';

    const nativeText =
      typeof item?.nativeText === 'string'
        ? item.nativeText.slice(0, 5000)
        : '';

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      seen.has(page)
    ) {
      return json({
        error: 'Invalid or duplicate page number in OCR request.'
      }, 400);
    }

    if (
      !imageBase64 ||
      imageBase64.length > MAX_IMAGE_BASE64 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(imageBase64)
    ) {
      return json({
        error: `The image for page ${page} is missing or too large.`
      }, 413);
    }

    seen.add(page);

    pages.push({
      page,
      imageBase64,
      nativeText
    });
  }

  const parts = [{
    text: OCR_SYSTEM +
      '\n\nRead these pages in the supplied order. Keep all page numbers exactly as provided.'
  }];

  for (const item of pages) {

    parts.push({
      text:
        `\n\nPAGE NUMBER: ${item.page}\n` +
        `NATIVE PDF TEXT (do not repeat it):\n` +
        `${item.nativeText || '[No selectable text was extracted from this page.]'}`
    });

    parts.push({
      inline_data: {
        mime_type: 'image/jpeg',
        data: item.imageBase64
      }
    });
  }

  const call = await callGemini({
    contents: [{
      role: 'user',
      parts
    }],
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.1,
      maxOutputTokens: 6500
    }
  });

  if (!call.ok) {
    const err = geminiError({ ...call.result, fallbackAttempted: call.fallbackAttempted, attempts: call.attempts }, call.status);

    return json(
      err,
      call.status === 429 ? 429 :
      call.status === 503 || call.status === 504 ? 503 :
      502
    );
  }

  let output = call.result?.candidates?.[0]?.content?.parts
    ?.map(part => part.text || '')
    .join('')
    .trim();

  if (!output) {
    return json({
      error: 'The document reader returned an empty result. Please retry.',
      code: 'AI_INVALID_RESPONSE',
      stage: 'pdf-reading'
    }, 502);
  }

  output = output
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/, '')
    .trim();

  let parsed;

  try {
    parsed = JSON.parse(output);
  } catch {
    return json({
      error: 'The document reader returned an invalid structured response.',
      code: 'AI_INVALID_RESPONSE',
      stage: 'pdf-reading'
    }, 502);
  }

  if (!Array.isArray(parsed.pages)) {
    return json({
      error: 'The document reader did not return page-by-page content.',
      code: 'AI_INVALID_RESPONSE',
      stage: 'pdf-reading'
    }, 502);
  }

  const normalized = parsed.pages.map(item => ({
    page: Number(item.page),

    additionalText:
      typeof item.additionalText === 'string'
        ? item.additionalText.slice(0, 12000)
        : '',

    visualNotes:
      typeof item.visualNotes === 'string'
        ? item.visualNotes.slice(0, 3000)
        : ''

  })).filter(item => seen.has(item.page));

  for (const page of pages) {

    if (!normalized.some(item => item.page === page.page)) {
      normalized.push({
        page: page.page,
        additionalText: '',
        visualNotes: ''
      });
    }
  }

  normalized.sort((a, b) => a.page - b.page);

  return json({
    pages: normalized,
    model: call.model || MODEL,
    fallbackAttempted: call.fallbackAttempted || false
  });
}

/* =====================================
   MINWAAT LEARNING ENGINE
===================================== */

const SYSTEM = `
You are MINWAAT, an evidence-grounded instructional
design engine.

Convert the learner's supplied educational source
into a concise, accurate, inclusive learning journey.

NON-NEGOTIABLE RULES:

- Use ONLY information supported by the supplied source.
- Do not invent dates, people, quotes, dialogue,
  causes, locations, map coordinates or scientific facts.
- Preserve source page numbers.
- Every section and scene must provide source evidence.
- Distinguish source facts from visual reconstruction.
- Content marked as a visual observation is NOT
  a verbatim source quotation.
- For Islamic and religious subjects, never depict
  prophets or revered religious figures.
- Never invent dialogue attributed to historical people.
- No graphic violence.
- Battles are explained using maps, terrain,
  neutral labels and abstract movement markers.
- Use inclusive, gender-neutral language.
- Do not assume learner age, gender or grade.
- Create 4 to 6 sections.
- Create 3 to 5 video scenes.
- Create exactly 5 quiz questions.
- Every quiz question must have 4 options
  and one correct answer.
- Visual type must be one of:
  earth, map, battle-map, timeline,
  documentary, environment, symbolic, diagram.
- Narration must be concise and source-grounded.
- Return JSON only.

JSON SHAPE:

{
 "title":"...",
 "subject":"...",
 "level":"مبتدئ/متوسط/متقدم or beginner/intermediate/advanced",
 "overview":"...",
 "recommendation":"read|visual|video",
 "visualType":"earth|map|battle-map|timeline|documentary|environment|symbolic|diagram",

 "sections":[
  {
   "title":"...",
   "explanation":"...",
   "bullets":["..."],
   "evidence":"short exact quote",
   "pages":[1]
  }
 ],

 "scenes":[
  {
   "title":"...",
   "narration":"...",
   "visualDescription":"...",
   "visualType":"map|battle-map|timeline|documentary|environment|symbolic|diagram|earth",
   "sourceEvidence":"...",
   "pages":[1]
  }
 ],

 "quiz":[
  {
   "question":"...",
   "options":["...","...","...","..."],
   "correctIndex":0,
   "concept":"...",
   "explanation":"...",
   "pages":[1]
  }
 ]
}

If the source is too short for a reliable quiz,
state this in overview.

Do not invent unsupported details.
Keep all generated output in the requested language.
`;

async function createLearningJourney(input) {

  if (input.consent !== true) {
    return json({
      error: 'Consent is required before source processing.'
    }, 400);
  }

  const text =
    typeof input.text === 'string'
      ? input.text.trim()
      : '';

  const language =
    input.language === 'en'
      ? 'English'
      : 'Arabic';

  const sourceName =
    typeof input.sourceName === 'string'
      ? input.sourceName.slice(0, 180)
      : 'User source';

  const sourceType =
    ['pdf', 'text', 'url'].includes(input.sourceType)
      ? input.sourceType
      : 'text';

  if (text.length < MIN_TEXT) {
    return json({
      error: 'Please provide at least 100 characters of readable source text.'
    }, 400);
  }

  if (text.length > MAX_TEXT) {
    return json({
      error: `Maximum source length is ${MAX_TEXT} characters.`
    }, 413);
  }

  const prompt = `
Create a MINWAAT learning journey in ${language}.

SOURCE NAME:
${sourceName}

SOURCE TYPE:
${sourceType}

TITLE FIDELITY:
- If SOURCE TYPE is pdf, preserve SOURCE NAME exactly as the learning journey title.
- Do not replace, paraphrase, embellish, or reinterpret the PDF filename/title.
- If the source text contains a clear internal document heading, mention it as a subtitle or in the overview; do not silently rename the source.

LEARNER PROFILE:
Unspecified. Keep the language inclusive and accessible.

SOURCE TEXT START

${text}

SOURCE TEXT END

Return the required JSON only.

Preserve [صفحة N] or [Page N] markers.

Treat visual observations as helpful page context,
not verbatim quotations.

Do not state that you opened a URL.
Only the supplied transcript/text is provided.
`;

  const call = await callGemini({

    systemInstruction: {
      parts: [{
        text: SYSTEM
      }]
    },

    contents: [{
      role: 'user',
      parts: [{
        text: prompt
      }]
    }],

    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.2,
      maxOutputTokens: 7000
    }

  });

  if (!call.ok) {

    const err = geminiError({ ...call.result, fallbackAttempted: call.fallbackAttempted, attempts: call.attempts }, call.status);

    return json(
      err,
      call.status === 429 ? 429 :
      call.status === 503 || call.status === 504 ? 503 :
      502
    );
  }

  let output = call.result?.candidates?.[0]?.content?.parts
    ?.map(part => part.text || '')
    .join('')
    .trim();

  if (!output) {
    return json({
      error: 'The model returned an empty response. Please retry.',
      code: 'AI_INVALID_RESPONSE',
      stage: 'journey-generation'
    }, 502);
  }

  output = output
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/, '')
    .trim();

  let course;

  try {
    course = JSON.parse(output);
  } catch {
    return json({
      error: 'The model returned invalid JSON. Please retry with a shorter source.',
      code: 'AI_INVALID_RESPONSE',
      stage: 'journey-generation'
    }, 502);
  }

  if (
    !course ||
    !Array.isArray(course.sections) ||
    !Array.isArray(course.scenes) ||
    !Array.isArray(course.quiz)
  ) {
    return json({
      error: 'The learning journey is incomplete. Please retry.',
      code: 'AI_INVALID_RESPONSE',
      stage: 'journey-generation'
    }, 502);
  }

  course.sections = course.sections.slice(0, 6);
  course.scenes = course.scenes.slice(0, 5);
  course.quiz = course.quiz.slice(0, 5);

  if (!['read', 'visual', 'video'].includes(course.recommendation)) {
    course.recommendation = 'read';
  }

  if (![
    'earth',
    'map',
    'battle-map',
    'timeline',
    'documentary',
    'environment',
    'symbolic',
    'diagram'
  ].includes(course.visualType)) {
    course.visualType = 'diagram';
  }

  return json({
    course,
    model: call.model || MODEL,
    fallbackAttempted: call.fallbackAttempted || false
  });
}

/* =====================================
   NETLIFY FUNCTION ENTRY
===================================== */

export default async (request) => {

  if (request.method !== 'POST') {
    return json({
      error: 'Method not allowed.'
    }, 405);
  }

  if (rateLimited(request)) {
    return json({
      error: 'MINWAAT request limit reached. Please wait ten minutes before trying again.',
      code: 'APP_RATE_LIMIT',
      retryable: true
    }, 429);
  }

  let input;

  try {
    input = await request.json();
  } catch {
    return json({
      error: 'Invalid request body.'
    }, 400);
  }

  // Public HTTPS page extraction does not require Gemini; only semantic analysis and OCR do.
  if (input.action === 'fetch_url') {
    return fetchPublicPage(input);
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (input.action === 'extract') {
    if (!apiKey) {
      return json({
        error: 'AI_NOT_CONFIGURED',
        code: 'AI_NOT_CONFIGURED',
        retryable: false
      }, 503);
    }
    return extractPageImages(input);
  }

  if (!apiKey) {
    return json({
      error: 'AI_NOT_CONFIGURED',
      code: 'AI_NOT_CONFIGURED',
      retryable: false
    }, 503);
  }

  return createLearningJourney(input);
};
