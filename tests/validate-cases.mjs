// Checks the invented example cases in site/cases.js. Node only, no dependencies.
//   node site/tests/validate-cases.mjs          (exit code 1 if any case fails)
// Errors (FAIL): missing or non-numeric fields, NaN, negative money, ages out of order, values out of range,
//   and Coast FI cases whose savings can't come from take-home minus spending plus a plausible corporate amount.
// Warnings (WARN): numbers that are possible but unusual (for example a large portfolio for a young doctor).
// For Coast FI and Part-time FI it also runs the pages' own calculator code on each case and prints the verdicts.
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = f => fs.readFileSync(path.join(SITE, f), "utf8");

// Assumptions for the plausibility checks (not tax rates; change them here if they look wrong)
const CORP_MAX = 100000;   // most a case can plausibly save each year in a corporation, beyond take-home minus spending
const RES_END = 30;        // age most doctors finish residency
const GROWTH = 1.6;        // generous allowance for market growth when checking invested assets against years of saving

const ctx = { window: {}, console, Math };
vm.createContext(ctx);
vm.runInContext(read("cases.js"), ctx);
const POLLS = ctx.window.PMC_POLLS;
if (!POLLS) { console.error("cases.js did not set window.PMC_POLLS"); process.exit(1); }

// Pull the pure tax helpers from engine.js (from the top down to cppSelf) and the calculators from the two pages,
// so the verdicts below use exactly the code the site runs.
const eng = read("engine.js"), engCut = eng.indexOf("function cppSelf");
let calcOK = true;
try {
  vm.runInContext(eng.slice(0, engCut) + "\nthis.personalTax=personalTax; this.cppParts=cppParts;", ctx);
  const grab = (file, from, to) => { const s = read(file), i = s.indexOf(from), j = s.indexOf(to, i);
    if (i < 0 || j < 0) throw new Error(`can't find calculator code in ${file}`); return s.slice(i, j); };
  vm.runInContext(grab("coastfi.html", "function calc(v){", "function update(){") + "\nthis.coastCalc=calc;", ctx);
  vm.runInContext(grab("parttime.html", "const retSpend=", "const fteTxt") + "\nthis.partAnalyse=analyse; this.takeHome=takeHome;", ctx);
} catch (e) { calcOK = false; console.log("Note: couldn't load the calculator code (" + e.message + "); verdicts skipped.\n"); }

const k = v => "$" + Math.round(v / 1000) + "k";
const num = (c, f) => typeof c[f] === "number" && Number.isFinite(c[f]);

// Field rules per tool: [field, type, min, max]. "money" means a number >= 0.
const RULES = {
  afford: [["t","str"],["p","num",100,10000],["i1","num",0,3000],["i2","num",0,3000],["sav","num",0,20000],["kids","num",0,10],["spend","num",0,50000],["res","bool"],["loc","bool"],["mat","bool"]],
  inc:    [["who","str"],["age","num",25,80],["bill","num",1,5e6],["ovh","num",0,0.9],["spend","num",1,1e6],["ret","num",40,85]],
  coast:  [["age","num",25,80],["fi","num",30,85],["assets","num",0,5e7],["save","num",0,2e6],["now","num",1,2e6],["spend","num",1,2e6],["take","num",1,5e6]],
  part:   [["age","num",25,80],["fte","num",0.2,0.9],["assets","num",0,5e7],["spend","num",1,2e6],["bill","num",1,5e6],["fixed","num",0,5e6],["varoh","num",0,0.5],["stop","num",30,85]],
  leave:  [["who","str"],["weeks","num",1,78],["inc","num",1,5e6],["fixed","num",0,1e6],["partner","num",0,1e6],["spend","num",0,1e6],["cash","num",0,1e7]],
};

const extra = {
  inc(c, E, W) { if (num(c,"ret") && num(c,"age") && c.ret <= c.age) E.push(`retires at ${c.ret}, not after age ${c.age}`); },
  coast(c, E, W) {
    if (c.fi <= c.age) E.push(`retire age ${c.fi} is not after age ${c.age}`);
    const room = c.take - c.now, corp = c.save - Math.max(0, room);
    if (room < 0) W.push(`spends ${k(c.now)} but takes home ${k(c.take)}`);
    if (corp > CORP_MAX) E.push(`saves ${k(c.save)} but take-home minus spending is ${k(room)}: needs ${k(corp)} a year in the corporation (plausible up to ${k(CORP_MAX)})`);
    else if (corp > 0) W.push(`about ${k(corp)} a year of the savings must be in the corporation (shown on the card)`);
    const yrs = Math.max(1, c.age - RES_END), cap = yrs * Math.max(c.save, Math.max(0, room)) * GROWTH + 100000;
    if (c.assets > cap) W.push(`${k(c.assets)} invested at ${c.age} is a lot for ${yrs} year${yrs>1?"s":""} of saving ${k(c.save)}`);
    if (c.spend > c.now) W.push(`retirement spending ${k(c.spend)} is above spending now ${k(c.now)}`);
  },
  part(c, E, W) {
    const stop = c.stop ?? 65; if (stop <= c.age) E.push(`fully retires at ${stop}, not after age ${c.age}`);
    const net = c.fte * c.bill * (1 - c.varoh) - c.fixed;
    if (net < 0) W.push(`at ${c.fte} FTE the practice loses ${k(-net)} a year`);
    if (calcOK) { const full = ctx.takeHome({ ...c, tax: .25 }, 1);
      if (full < c.spend) W.push(`full-time take-home ${k(full)} is below spending ${k(c.spend)}`); }
  },
  leave(c, E, W) { if (c.weeks > 52) W.push(`${c.weeks} weeks of leave`); },
};

let fails = 0, warns = 0, total = 0;
const lines = [];
for (const [tool, poll] of Object.entries(POLLS)) {
  const cases = poll.cases || [], rules = RULES[tool];
  let tf = 0, tw = 0;
  if (!Array.isArray(poll.options) || poll.options.length < 2) { lines.push(`  FAIL ${tool}: options missing`); tf++; }
  cases.forEach((c, i) => {
    const E = [], W = [];
    if (!rules) W.push("no rules for this tool");
    else for (const [f, t, lo, hi] of rules) {
      if (!(f in c)) { if (!(tool === "part" && f === "stop") && !(tool === "coast" && f === "fi")) E.push(`missing ${f}`); continue; }
      const v = c[f];
      if (t === "str" && (typeof v !== "string" || !v.trim())) E.push(`${f} is not text`);
      if (t === "bool" && typeof v !== "boolean") E.push(`${f} is not true/false`);
      if (t === "num") { if (typeof v !== "number" || Number.isNaN(v) || !Number.isFinite(v)) E.push(`${f} is not a number (${v})`);
        else if (v < 0) E.push(`${f} is negative (${v})`);
        else if (v < lo || v > hi) E.push(`${f}=${v} is outside ${lo}–${hi}`); }
    }
    for (const [f, v] of Object.entries(c)) if (typeof v === "number" && !Number.isFinite(v)) E.push(`${f} is NaN or infinite`);
    if (!E.length && extra[tool]) extra[tool](c, E, W);
    total++;
    if (E.length) { tf++; lines.push(`  FAIL ${tool} #${i}: ${E.join("; ")}`); }
    if (W.length) { tw++; lines.push(`  warn ${tool} #${i}: ${W.join("; ")}`); }
  });
  fails += tf; warns += tw;
  console.log(`${tf ? "FAIL" : "ok  "} ${tool.padEnd(6)} ${String(cases.length).padStart(3)} cases, ${tf} failing, ${tw} with warnings`);
}
if (lines.length) console.log("\nDetails:\n" + lines.join("\n"));

if (calcOK) {
  const lab = { y: "yes/now", c: "within 5 years", n: "not yet" };
  const coast = POLLS.coast.cases.map(c => { const v = Object.assign({ fi: 60, pen: 25000, tax: .25, r: .04, swr: .04 }, c), s = ctx.coastCalc(v);
    return s.coast === v.age ? "y" : s.coast !== null && s.coast - v.age <= 5 ? "c" : "n"; });
  const part = POLLS.part.cases.map(c => { const v = Object.assign({ stop: 65, pen: 25000, tax: .25, r: .04, swr: .04 }, c), a = ctx.partAnalyse(v);
    return a.sw === v.age ? "y" : a.sw !== null && a.sw - v.age <= 5 ? "c" : "n"; });
  const tally = a => Object.keys(lab).map(x => `${lab[x]} ${a.filter(y => y === x).length}`).join(", ");
  console.log(`\nCalculator verdicts (page code): coast ${tally(coast)}; part ${tally(part)}`);
  console.log("  coast: " + coast.join(""));
  console.log("  part:  " + part.join(""));
}
console.log(`\n${total} cases checked: ${fails} failing, ${warns} with warnings. ${fails ? "FAIL" : "PASS"}`);
process.exit(fails ? 1 : 0);
