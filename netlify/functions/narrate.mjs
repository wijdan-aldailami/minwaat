const TTS_MODEL =
  process.env.GEMINI_TTS_MODEL || "gemini-3.8-flash-tts";

const TEXT_MODEL =
  process.env.GEMINI_TEXT_MODEL || "gemini-3.8-flash";

const FALLBACK_TEXT_MODEL =
  process.env.GEMINI_TEXT_FALLBACK_MODEL || "gemini-3.5-flash-lite";

const FALLBACK_TTS_MODEL =
  process.env.GEMINI_TTS_FALLBACK_MODEL || "gemini-3.8-flash-lite-tts";

const TRANSLATION_TIMEOUT_MS = 8000;
const TTS_TIMEOUT_MS = 22000;
const TTS_FALLBACK_TIMEOUT_MS = 15000;

const recentRequests = new Map();

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

function providerFailure(message, status = 502, diagnostics = {}) {
  let code = "AI_PROVIDER_ERROR";
  let httpStatus = 502;
  let retryable = false;

  if (status === 429) {
    code = "AI_RATE_LIMIT";
    httpStatus = 429;
    retryable = true;
  } else if (
    [500, 502, 503, 504].includes(status) ||
    /timed out|timeout|network request failed/i.test(message || "")
  ) {
    code = "AI_TEMPORARILY_BUSY";
    httpStatus = 503;
    retryable = true;
  }

  return json({
    error: message || "The AI provider could not complete the request.",
    code,
    providerStatus: status,
    retryable,
    ...diagnostics
  }, httpStatus);
}

function rateLimited(request) {
  const ip =
    request.headers.get("x-nf-client-connection-ip") || "unknown";

  const now = Date.now();
  const windowMs = 600000;

  const current = (recentRequests.get(ip) || [])
    .filter(time => now - time < windowMs);

  if (current.length >= 8) return true;

  current.push(now);
  recentRequests.set(ip, current);

  return false;
}

async function translateText(text, source, target, key) {
  if (source === target) {
    return { text, model: null, fallbackAttempted: false, modelsTried: [] };
  }

  const targetName = target === "en"
    ? "English"
    : "Modern Standard Arabic";
  const models = [...new Set([TEXT_MODEL, FALLBACK_TEXT_MODEL].filter(Boolean))];
  const attempts = [];
  let lastStatus = 502;
  let lastMessage = "Translation failed.";

  for (let index = 0; index < models.length; index++) {
    const model = models[index];
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": key
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{
                text: `Translate this educational narration into ${targetName}.
Preserve all names, dates, facts and meaning.
Return only the translation.`
              }]
            },
            contents: [{
              role: "user",
              parts: [{ text }]
            }],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 1400
            }
          }),
          signal: AbortSignal.timeout(TRANSLATION_TIMEOUT_MS)
        }
      );

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        lastStatus = response.status;
        lastMessage = result.error?.message || "Translation failed.";
        attempts.push({ model, status: lastStatus });
        if (![404, 429, 500, 502, 503, 504].includes(lastStatus) || index === models.length - 1) break;
        continue;
      }

      const translated = result.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("")
        .trim();

      if (!translated) {
        lastStatus = 502;
        lastMessage = "Gemini returned an empty translation.";
        attempts.push({ model, status: lastStatus });
        if (index === models.length - 1) break;
        continue;
      }

      attempts.push({ model, status: response.status });
      return {
        text: translated,
        model,
        fallbackAttempted: index > 0,
        modelsTried: [...new Set(attempts.map(item => item.model))]
      };
    } catch (error) {
      lastStatus = error?.name === "TimeoutError" ? 504 : 502;
      lastMessage = error?.name === "TimeoutError"
        ? "Translation request timed out."
        : (error?.message || "Translation network request failed.");
      attempts.push({ model, status: lastStatus, timeout: error?.name === "TimeoutError" });
      if (index === models.length - 1) break;
    }
  }

  const error = new Error(lastMessage);
  error.status = lastStatus;
  error.fallbackAttempted = attempts.length > 1;
  error.modelsTried = [...new Set(attempts.map(item => item.model))];
  throw error;
}

function pcmToWavBase64(base64, sampleRate = 24000) {
  const binary = atob(base64);
  const pcm = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    pcm[i] = binary.charCodeAt(i);
  }

  const buffer = new ArrayBuffer(44 + pcm.length);
  const view = new DataView(buffer);

  function write(offset, value) {
    for (let i = 0; i < value.length; i++) {
      view.setUint8(offset + i, value.charCodeAt(i));
    }
  }

  write(0, "RIFF");
  view.setUint32(4, 36 + pcm.length, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, pcm.length, true);

  new Uint8Array(buffer, 44).set(pcm);

  let result = "";
  const bytes = new Uint8Array(buffer);

  for (let i = 0; i < bytes.length; i += 8192) {
    result += String.fromCharCode(
      ...bytes.subarray(i, Math.min(i + 8192, bytes.length))
    );
  }

  return btoa(result);
}

async function generateSpeech(text, style, apiKey) {
  const models = [...new Set([TTS_MODEL, FALLBACK_TTS_MODEL].filter(Boolean))];
  const attempts = [];
  let lastStatus = 502;
  let lastMessage = "The speech model did not return audio.";

  for (let index = 0; index < models.length; index++) {
    const model = models[index];
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
          },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text,
                speechMetadata: { style }
              }]
            }],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: {
                  voice: "Kore"
                }
              }
            }
          }),
          signal: AbortSignal.timeout(index === 0 ? TTS_TIMEOUT_MS : TTS_FALLBACK_TIMEOUT_MS)
        }
      );

      const result = await response.json().catch(() => ({}));
      const audioPart = response.ok
        ? result.candidates?.[0]?.content?.parts?.find(part => part.inlineData?.data)
        : null;

      if (response.ok && audioPart) {
        attempts.push({ model, status: response.status });
        return {
          audio: audioPart.inlineData.data,
          mime: audioPart.inlineData.mimeType || "",
          model,
          fallbackAttempted: index > 0,
          attempts
        };
      }

      lastStatus = response.ok ? 502 : response.status;
      lastMessage = result.error?.message ||
        (response.ok ? "Gemini returned no audio data." : "Gemini TTS request failed.");
      attempts.push({ model, status: lastStatus });

      const retryable = [404, 429, 500, 502, 503, 504].includes(lastStatus);
      if (!retryable || index === models.length - 1) break;
    } catch (error) {
      lastStatus = error?.name === "TimeoutError" ? 504 : 502;
      lastMessage = error?.name === "TimeoutError"
        ? "Gemini TTS request timed out."
        : (error?.message || "Gemini TTS network request failed.");
      attempts.push({ model, status: lastStatus, timeout: error?.name === "TimeoutError" });

      if (index === models.length - 1) break;
    }
  }

  const error = new Error(lastMessage);
  error.status = lastStatus;
  error.stage = "speech-generation";
  error.fallbackAttempted = attempts.length > 1;
  error.modelsTried = [...new Set(attempts.map(item => item.model))];
  error.attempts = attempts;
  throw error;
}

export default async function handler(request) {
  if (request.method !== "POST") {
    return json({ error: "Method not allowed." }, 405);
  }

  if (rateLimited(request)) {
    return json({
      error: "MINWAAT narration request limit reached. Please wait ten minutes before trying again.",
      code: "APP_RATE_LIMIT",
      retryable: true
    }, 429);
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return json({
      error: "AI_NOT_CONFIGURED",
      code: "AI_NOT_CONFIGURED",
      retryable: false
    }, 503);
  }

  let input;

  try {
    input = await request.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  const text = typeof input.text === "string"
    ? input.text.trim()
    : "";

  const language = input.language === "en" ? "en" : "ar";

  const sourceLanguage =
    input.sourceLanguage === "en" ? "en" :
    input.sourceLanguage === "ar" ? "ar" :
    language;

  if (text.length < 10) {
    return json({ error: "Narration text is too short." }, 400);
  }

  if (text.length > 1000) {
    return json({ error: "Narration is too long." }, 413);
  }

  try {
    let narration;
    let translation;
    try {
      translation = await translateText(text, sourceLanguage, language, apiKey);
      narration = translation.text;
    } catch (error) {
      const status = Number(error?.status) ||
        (error?.name === "TimeoutError" || error?.name === "AbortError" ? 504 : 502);
      console.error("MINWAAT narration translation failed:", status, error?.message);
      return providerFailure(error?.message || "Narration translation failed.", status, {
        stage: "translation",
        fallbackAttempted: Boolean(error?.fallbackAttempted),
        modelsTried: error?.modelsTried || [TEXT_MODEL]
      });
    }

    const style = language === "ar"
      ? "Speak in clear Modern Standard Arabic. Use a warm, professional educational documentary voice. Speak naturally and pronounce Arabic words correctly. Read the exact text without adding information."
      : "Speak in clear English. Use a warm, professional educational documentary voice. Speak naturally and read the exact text without adding information.";

    let speech;
    try {
      speech = await generateSpeech(narration, style, apiKey);
    } catch (error) {
      const status = Number(error?.status) || 502;
      console.error("MINWAAT speech generation failed:", JSON.stringify({
        status,
        modelsTried: error?.modelsTried || [],
        message: error?.message || "Unknown TTS error"
      }));
      return providerFailure(error?.message || "TTS generation failed.", status, {
        stage: "speech-generation",
        fallbackAttempted: Boolean(error?.fallbackAttempted),
        modelsTried: error?.modelsTried || []
      });
    }

    const audio = speech.audio;
    const mime = speech.mime || "";
    let audioBase64;
    let mimeType;

    if (mime.toLowerCase().includes("wav")) {
      audioBase64 = audio;
      mimeType = "audio/wav";
    } else {
      const rate = mime.match(/rate=(\d+)/i);
      const sampleRate = rate ? Number(rate[1]) : 24000;
      audioBase64 = pcmToWavBase64(audio, sampleRate);
      mimeType = "audio/wav";
    }

    if (audioBase64.length > 5500000) {
      return json({ error: "Audio file is too large.", code: "AUDIO_TOO_LARGE" }, 413);
    }

    return json({
      audioBase64,
      mimeType,
      language,
      model: speech.model,
      fallbackAttempted: speech.fallbackAttempted,
      translationModel: translation.model,
      translationFallbackAttempted: translation.fallbackAttempted,
      success: true
    });

  } catch (error) {
    console.error("MINWAAT narration error:", error);
    const status = Number(error?.status) ||
      (error?.name === "TimeoutError" || error?.name === "AbortError" ? 504 : 502);
    return providerFailure(error?.message || "Narration generation failed.", status, {
      stage: "audio-packaging"
    });
  }
    }
