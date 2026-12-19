(function (root) {
  "use strict";

  function splitSource(text) {
    const clean = String(text || "")
      .replace(/\r/g, "\n")
      .replace(/\[(?:صفحة|Page)\s+\d+\]/gi, " ")
      .replace(/[ \t]+/g, " ")
      .trim();

    const punctuated = clean.replace(/([.!?؟؛])\s+/g, "$1\n");
    let parts = punctuated.split(/\n+/).map(x => x.trim()).filter(x => x.length >= 24);

    if (parts.length < 2) {
      const words = clean.split(/\s+/).filter(Boolean);
      parts = [];
      for (let i = 0; i < words.length; i += 42) {
        const piece = words.slice(i, i + 42).join(" ").trim();
        if (piece.length >= 24) parts.push(piece);
      }
    }

    if (parts.length < 2 && clean.length >= 100) {
      const midpoint = Math.floor(clean.length / 2);
      const splitAt = clean.lastIndexOf(" ", midpoint);
      const cut = splitAt > 20 ? splitAt : midpoint;
      parts = [clean.slice(0, cut).trim(), clean.slice(cut).trim()].filter(x => x.length >= 24);
    }

    return parts;
  }

  function build(source, language) {
    const text = String(source && source.text || "").trim();
    if (text.length < 100) throw new Error("LOCAL_SOURCE_TOO_SHORT");

    const lang = language === "en" ? "en" : "ar";
    const pieces = splitSource(text);
    if (pieces.length < 2) throw new Error("LOCAL_SOURCE_CANNOT_SPLIT");

    const count = Math.min(4, Math.max(2, Math.ceil(pieces.length / 3)));
    const groupSize = Math.ceil(pieces.length / count);
    const chunks = [];
    for (let i = 0; i < pieces.length; i += groupSize) {
      chunks.push(pieces.slice(i, i + groupSize).join(" ").trim());
    }
    while (chunks.length > 4) chunks[chunks.length - 2] += " " + chunks.pop();
    if (chunks.length < 2) throw new Error("LOCAL_SOURCE_CANNOT_SPLIT");

    const sectionLabels = lang === "ar"
      ? ["المقطع الأول", "المقطع الثاني", "المقطع الثالث", "المقطع الرابع"]
      : ["Part one", "Part two", "Part three", "Part four"];

    const sections = chunks.map((chunk, index) => {
      const sentences = chunk.split(/(?<=[.!?؟؛])\s+/).filter(Boolean);
      const bullets = sentences.slice(0, 3);
      if (!bullets.length) bullets.push(chunk.slice(0, 180));
      return {
        title: sectionLabels[index] || (lang === "ar" ? "المقطع " + (index + 1) : "Part " + (index + 1)),
        explanation: chunk,
        bullets,
        evidence: chunk.slice(0, 220),
        pages: []
      };
    });

    const summaries = sections.map(section => {
      const first = String(section.bullets[0] || section.explanation).trim();
      return first.length > 125 ? first.slice(0, 122) + "…" : first;
    });

    const quiz = sections.map((section, index) => ({
      question: lang === "ar"
        ? "أي عبارة ترتبط بالمقطع " + (index + 1) + " من المصدر؟"
        : "Which statement belongs to source part " + (index + 1) + "?",
      options: summaries,
      correctIndex: index,
      concept: section.title,
      explanation: lang === "ar"
        ? "الاختيار الصحيح مقتبس من بداية هذا المقطع. هذا سؤال مراجعة آلي بسيط وليس تقييماً دلالياً."
        : "The correct choice is taken from the start of this part. This is a simple source-check, not a semantic assessment.",
      pages: []
    }));

    const title = String(source.sourceName || (lang === "ar" ? "رحلة من مصدر نصي" : "Source-based journey"));
    let overview = lang === "ar"
      ? "وضع محلي احتياطي: بُنيت هذه الرحلة من نص المصدر مباشرة بعد تعذّر خدمة التحليل. جُمعت العبارات في مقاطع دون إضافة معلومات خارج النص. راجعي المخرجات قبل اعتمادها؛ الاختبار هنا مراجعة نصية بسيطة وليس اختبار فهم ذكي."
      : "Local fallback mode: this journey was assembled directly from the supplied source because the analysis service did not respond. Sentences were grouped without adding outside facts. Review the result; its quiz is a simple source check, not an AI comprehension assessment.";

    if (source.localOcrFallback) {
      overview += lang === "ar"
        ? " ملاحظة: استُخدم النص القابل للاستخراج من PDF فقط؛ قد لا تشمل الرحلة الصفحات المصوّرة التي تعذرت قراءتها."
        : " Note: only extractable PDF text was used; scanned pages that could not be read may be missing.";
    }

    return {
      title,
      subject: lang === "ar" ? "تعلم من المصدر" : "Source-based learning",
      level: lang === "ar" ? "مبدئي" : "Starter",
      overview,
      recommendation: "video",
      visualType: "diagram",
      sections,
      scenes: sections.map((section, index) => ({
        title: section.title,
        narration: section.bullets.join(" "),
        visualDescription: section.bullets[0] || section.title,
        visualType: "diagram",
        sourceEvidence: section.evidence,
        pages: []
      })),
      quiz,
      localFallback: true
    };
  }

  root.MinwaatLocalBuilder = Object.freeze({
    version: "1.0.0",
    build,
    splitSource
  });
})(window);
