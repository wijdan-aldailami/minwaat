import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../local-journey.js", import.meta.url), "utf8");
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(source, sandbox, { filename: "local-journey.js" });
const builder = sandbox.window.MinwaatLocalBuilder;

assert.ok(builder, "Local journey builder must register itself");
assert.equal(builder.version, "1.0.0");

const sourceText = [
  "تدور دورة الماء في الطبيعة باستمرار. تسخّن الشمس مياه البحار والأنهار فيحدث التبخر.",
  "يرتفع بخار الماء إلى طبقات الجو العليا ثم يبرد ويتحول إلى قطرات صغيرة في عملية التكاثف.",
  "تتجمع القطرات في السحب ثم يعود الماء إلى سطح الأرض على هيئة أمطار أو ثلوج.",
  "تجري المياه فوق سطح الأرض أو تتسرب إلى التربة ثم تصل إلى الأنهار والبحار."
].join("\n\n");

const course = builder.build({
  sourceName: "دورة الماء",
  sourceType: "text",
  text: sourceText
}, "ar");

assert.equal(course.localFallback, true);
assert.equal(course.recommendation, "video");
assert.ok(course.sections.length >= 2 && course.sections.length <= 4);
assert.equal(course.sections.length, course.scenes.length);
assert.equal(course.sections.length, course.quiz.length);
assert.ok(course.sections.every(section => sourceText.includes(section.evidence)));
assert.ok(course.scenes.every(scene => sourceText.includes(scene.narration)));
assert.ok(course.overview.includes("وضع محلي احتياطي"));

const english = builder.build({
  sourceName: "Water cycle",
  text: "The water cycle moves water through evaporation and condensation. Water vapor cools and forms clouds. Precipitation returns water to the ground and streams carry it back to the ocean. ".repeat(2)
}, "en");
assert.ok(english.overview.includes("Local fallback mode"));
assert.ok(english.sections.length >= 2);

assert.throws(() => builder.build({ text: "Too short" }, "ar"), /LOCAL_SOURCE_TOO_SHORT/);
console.log("MINWAAT local fallback tests passed: source-only grouping, scene generation, quiz grounding, and short-input guard.");
