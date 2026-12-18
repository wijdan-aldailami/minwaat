import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../motion-engine.js", import.meta.url), "utf8");
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(source, sandbox, { filename: "motion-engine.js" });
const engine = sandbox.window.MinwaatMotionEngine;

assert.ok(engine, "Motion Engine must register itself on window");
assert.equal(engine.version, "1.0.0");

const cases = [
  ["دورة الماء والتبخر والتكاثف", "water"],
  ["النظام الشمسي ومدارات الكواكب", "solar"],
  ["تركيب الذرة والإلكترونات", "atom"],
  ["البناء الضوئي في النبات", "plant"],
  ["البركان والحمم البركانية", "volcano"],
  ["تركيب الخلية والغشاء", "cell"],
  ["الدائرة الكهربائية والتيار", "circuit"],
  ["طبقات الأرض والوشاح", "earth"],
  ["مسار الهجرة عبر الخريطة", "map"],
  ["التسلسل الزمني للأحداث", "timeline"],
  ["مفهوم عام", "diagram"]
];

for (const [title, expected] of cases) {
  const scene = { title: { ar: title, en: title }, visualType: "diagram" };
  const actual = engine.classify(scene, {}, {}, "ar");
  assert.equal(actual, expected, "Expected classifier for: " + title);
}

let drawCalls = 0;
const gradient = { addColorStop() {} };
const ctx = new Proxy({
  createLinearGradient() { return gradient; },
  createRadialGradient() { return gradient; },
  measureText(text) { return { width: String(text).length * 9 }; },
  roundRect() {},
  setLineDash() {},
  fillText() { drawCalls++; },
  fill() { drawCalls++; },
  stroke() { drawCalls++; }
}, {
  get(target, key) {
    if (key in target) return target[key];
    return function () { drawCalls++; };
  },
  set(target, key, value) {
    target[key] = value;
    return true;
  }
});
const canvas = { width: 1280, height: 720, getContext: () => ctx };

for (const [title, expected] of cases) {
  const course = {
    title: { ar: "اختبار المحرك", en: "Engine test" },
    sections: [{ title: { ar: title, en: title }, bullets: [{ ar: "مفهوم أول", en: "First concept" }, { ar: "مفهوم ثان", en: "Second concept" }] }],
    scenes: [{ title: { ar: title, en: title }, narration: { ar: "شرح توضيحي للمشهد.", en: "An explanatory scene narration." }, visualType: "diagram" }]
  };
  const result = engine.render(canvas, 0, 0.5, course, "ar");
  assert.equal(result.type, expected);
  assert.equal(result.progress, 0.5);
}
const documentaryType = engine.classify({ title: { ar: "مشهد قصصي", en: "Story scene" }, visualType: "documentary" }, {}, {}, "ar");
assert.equal(documentaryType, "environment");
const documentaryCourse = {
  title: { ar: "رحلة", en: "Journey" },
  sections: [{ title: { ar: "المقطع", en: "Part" }, bullets: [] }],
  scenes: [{ title: { ar: "مشهد قصصي", en: "Story scene" }, narration: { ar: "توضيح.", en: "Illustration." }, visualType: "documentary" }]
};
assert.equal(engine.render(canvas, 0, 0.5, documentaryCourse, "ar").type, "environment");
assert.ok(drawCalls > 300, "Renderer must draw substantive canvas content for every scene family");
console.log("MINWAAT Motion Engine tests passed: 11 semantic scene families classified and rendered.");
