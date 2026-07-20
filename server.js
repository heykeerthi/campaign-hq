import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { SEED } from "./sample.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "campaigns.json");
const PORT = process.env.PORT || 3000;

const STAGES = ["brief", "concept", "production", "approval", "live", "wrapped"];
const OBJECTIVES = ["launch", "awareness", "community", "acquisition"];

// ---- store (flat JSON, atomic writes; campaigns number in dozens, not millions) ----

function load() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    save(SEED);
    return structuredClone(SEED);
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function save(campaigns) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DATA_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(campaigns, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

let campaigns = load();
const byId = (id) => campaigns.find((c) => c.id === id);

// ---- validation: the "no naked briefs" gate, enforced server-side ----

function validateNew(c) {
  const errors = [];
  if (!c.name?.trim()) errors.push("Campaign needs a name.");
  if (!c.product?.trim()) errors.push("Campaign needs a product.");
  if (!OBJECTIVES.includes(c.objective)) errors.push("Objective must be one of: " + OBJECTIVES.join(", "));
  if (!c.launchDate || !c.endDate) errors.push("Launch and end dates are required.");
  if (c.launchDate && c.endDate && c.endDate <= c.launchDate) errors.push("End date must be after launch.");
  const ns = c.northStar;
  if (!ns?.label?.trim() || !(Number(ns?.target) > 0))
    errors.push("This needs a north-star metric with a real number to hit. A campaign measured only in impressions is turned away.");
  const drivers = (c.drivers || []).filter((d) => d.label?.trim() && Number(d.target) > 0);
  if (drivers.length < 1) errors.push("Add at least one driver — a metric that moves the north star — with a target.");
  if (drivers.length > 4) errors.push("Four drivers max. If everything's a priority, nothing is.");
  return { errors, drivers };
}

function slug(name) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  let id = base, n = 2;
  while (byId(id)) id = `${base}-${n++}`;
  return id;
}

// grade from north-star attainment, the same honest scale everywhere
function gradeOf(attainment) {
  if (attainment >= 0.95) return "A";
  if (attainment >= 0.8) return "B";
  if (attainment >= 0.6) return "C";
  if (attainment >= 0.4) return "D";
  return "F";
}

// ---- weekly brief (heuristic, plus an optional Claude rewrite) ----

const DAY_MS = 86400000;
const todayStr = () => new Date().toISOString().slice(0, 10);
const between = (a, b) => Math.round((new Date(b) - new Date(a)) / DAY_MS);
const money = (n) => "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 });
const attainmentOf = (c) => {
  const n = c.northStar, a = Number(n.actual), t = Number(n.target);
  if (!t) return 0;
  return n.dir === "down" ? (a ? t / a : 0) : a / t;
};
function expectedOf(c) {
  const t = todayStr();
  if (t <= c.launchDate) return 0;
  if (t >= c.endDate) return 1;
  return between(c.launchDate, t) / Math.max(1, between(c.launchDate, c.endDate));
}
function healthOf(c) {
  if (c.stage === "wrapped") return null;
  if (c.stage === "live") {
    const e = expectedOf(c);
    if (e < 0.15) return "ok";
    const r = attainmentOf(c) / e;
    return r >= 0.85 ? "ok" : r >= 0.5 ? "warn" : "bad";
  }
  let slip = 0;
  const order = ["brief", "concept", "production", "approval", "live", "wrap"];
  const stageIdx = order.indexOf(c.stage === "live" ? "live" : c.stage);
  for (const g of order) {
    const gate = c.gates[g];
    if (!gate?.plan) continue;
    if (gate.actual) slip = Math.max(slip, between(gate.plan, gate.actual));
    else if (gate.plan < todayStr() && order.indexOf(g) <= stageIdx) slip = Math.max(slip, between(gate.plan, todayStr()));
  }
  return slip <= 0 ? "ok" : slip <= 5 ? "warn" : "bad";
}

function portfolioBrief(list) {
  const active = list.filter((c) => c.stage !== "wrapped");
  const n = active.length;
  const counts = { ok: 0, warn: 0, bad: 0 };
  for (const c of active) counts[healthOf(c)]++;
  const budget = active.reduce((s, c) => s + c.budget, 0);
  const spend = active.reduce((s, c) => s + c.spend, 0);

  const flags = active.filter((c) => healthOf(c) !== "ok").map((c) => {
    if (c.stage === "live") {
      return { name: c.name, why: `${Math.round(attainmentOf(c) * 100)}% of target with ${Math.round(expectedOf(c) * 100)}% of the run gone` };
    }
    const order = ["brief", "concept", "production", "approval", "live"];
    const g = order.find((k) => c.gates[k] && !c.gates[k].actual && c.gates[k].plan && c.gates[k].plan < todayStr());
    const d = g ? between(c.gates[g].plan, todayStr()) : 0;
    return { name: c.name, why: g ? `${g} is ${d} day${d === 1 ? "" : "s"} late, launch ${c.launchDate}` : "slipping before launch" };
  });

  const mix = {};
  for (const c of active) mix[c.objective] = (mix[c.objective] || 0) + 1;
  const missing = OBJECTIVES.filter((o) => !mix[o]);
  const over = Object.entries(mix).find(([, k]) => n && k / n > 0.55);
  let mixNote;
  if (over) mixNote = `You're leaning heavily on ${over[0]} campaigns (${over[1]} of ${n}) — check the mix is deliberate.`;
  else if (missing.length >= 2) mixNote = `Nothing running for ${missing.slice(0, 2).join(" or ")} right now.`;
  else mixNote = `A balanced spread across objectives.`;

  const spendPct = budget ? Math.round((spend / budget) * 100) : 0;
  const bullets = [];
  bullets.push(flags.length
    ? `Act this week: ${flags.slice(0, 2).map((f) => `${f.name} (${f.why})`).join("; ")}.`
    : `Every live campaign is pacing to plan — no fires this week.`);
  bullets.push(`Spend: ${money(spend)} of ${money(budget)} committed (${spendPct}%).`);
  bullets.push(mixNote);

  return {
    headline: `${n} active campaign${n === 1 ? "" : "s"} — ${counts.ok} on plan, ${counts.warn} drifting, ${counts.bad} off track.`,
    bullets
  };
}

async function claudeBrief(facts) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  const model = process.env.CLAUDE_MODEL || "claude-sonnet-5";
  const prompt = `You are a sharp CMO reviewing a marketing team's campaign portfolio on a Monday morning. The facts:\n\n${facts.headline}\n- ${facts.bullets.join("\n- ")}\n\nWrite 2-3 plain-English sentences: the one thing to act on first, and what's genuinely going well. No preamble, no fluff, no invented numbers.`;
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model, max_tokens: 300, messages: [{ role: "user", content: prompt }] }),
      signal: AbortSignal.timeout(12000)
    });
    if (!r.ok) return null;
    const d = await r.json();
    const text = (d.content || []).map((b) => b.text || "").join("").trim();
    return text || null;
  } catch { return null; }
}

// ---- app ----

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/state", (_req, res) => {
  res.json({ campaigns, stages: STAGES, objectives: OBJECTIVES });
});

app.get("/api/brief", async (_req, res) => {
  const facts = portfolioBrief(campaigns);
  const ai = await claudeBrief(facts);
  res.json({ ...facts, ai, aiOn: !!ai });
});

app.post("/api/campaigns", (req, res) => {
  const c = req.body || {};
  const { errors, drivers } = validateNew(c);
  if (errors.length) return res.status(400).json({ errors });

  const gates = {};
  const planDates = c.gates || {};
  for (const s of ["brief", "concept", "production", "approval", "live", "wrap"]) {
    gates[s] = { plan: planDates[s] || null, actual: s === "brief" ? (c.today || null) : null };
  }
  if (!gates.live.plan) gates.live.plan = c.launchDate;

  const record = {
    id: slug(c.name),
    name: c.name.trim(),
    product: c.product.trim(),
    objective: c.objective,
    owner: (c.owner || "—").trim().toUpperCase().slice(0, 3),
    budget: Number(c.budget) || 0,
    spend: 0,
    launchDate: c.launchDate,
    endDate: c.endDate,
    stage: "brief",
    gates,
    northStar: { label: c.northStar.label.trim(), unit: c.northStar.unit || "", target: Number(c.northStar.target), actual: 0 },
    drivers: drivers.map((d) => ({ label: d.label.trim(), unit: d.unit || "", target: Number(d.target), actual: 0 })),
    assets: [],
    decisions: [],
    lesson: null,
    grade: null
  };
  campaigns.push(record);
  save(campaigns);
  res.json({ ok: true, campaign: record });
});

app.post("/api/campaigns/:id/decision", (req, res) => {
  const c = byId(req.params.id);
  if (!c) return res.status(404).json({ errors: ["Unknown campaign."] });
  const text = (req.body?.text || "").trim();
  if (!text) return res.status(400).json({ errors: ["Decision text required."] });
  c.decisions.push({ date: req.body?.date || new Date().toISOString().slice(0, 10), text });
  save(campaigns);
  res.json({ ok: true, campaign: c });
});

app.post("/api/campaigns/:id/metric", (req, res) => {
  const c = byId(req.params.id);
  if (!c) return res.status(404).json({ errors: ["Unknown campaign."] });
  const { which, index, actual, spend } = req.body || {};
  if (spend !== undefined) c.spend = Number(spend) || 0;
  if (which === "northStar") c.northStar.actual = Number(actual) || 0;
  if (which === "driver" && c.drivers[index]) c.drivers[index].actual = Number(actual) || 0;
  save(campaigns);
  res.json({ ok: true, campaign: c });
});

app.post("/api/campaigns/:id/asset", (req, res) => {
  const c = byId(req.params.id);
  if (!c) return res.status(404).json({ errors: ["Unknown campaign."] });
  const { name, type, state, index } = req.body || {};
  if (index !== undefined && c.assets[index]) {
    if (state) c.assets[index].state = state;
  } else {
    if (!name?.trim()) return res.status(400).json({ errors: ["Asset name required."] });
    c.assets.push({ name: name.trim(), type: type || "content", state: state || "draft" });
  }
  save(campaigns);
  res.json({ ok: true, campaign: c });
});

app.post("/api/campaigns/:id/advance", (req, res) => {
  const c = byId(req.params.id);
  if (!c) return res.status(404).json({ errors: ["Unknown campaign."] });
  const i = STAGES.indexOf(c.stage);
  if (i < 0 || c.stage === "wrapped") return res.status(400).json({ errors: ["Nothing to advance."] });
  if (STAGES[i + 1] === "wrapped")
    return res.status(400).json({ errors: ["Use /wrap to close a campaign — it requires a lesson."] });
  c.stage = STAGES[i + 1];
  const gateKey = c.stage === "live" ? "live" : c.stage;
  if (c.gates[gateKey]) c.gates[gateKey].actual = new Date().toISOString().slice(0, 10);
  save(campaigns);
  res.json({ ok: true, campaign: c });
});

app.post("/api/campaigns/:id/wrap", (req, res) => {
  const c = byId(req.params.id);
  if (!c) return res.status(404).json({ errors: ["Unknown campaign."] });
  const lesson = (req.body?.lesson || "").trim();
  if (!/^(KEEP|KILL)/i.test(lesson))
    return res.status(400).json({ errors: ['REFUSED: the lesson must start with "KEEP" or "KILL" — a wrap without a verdict is a diary entry.'] });
  c.stage = "wrapped";
  c.gates.wrap.actual = new Date().toISOString().slice(0, 10);
  c.lesson = lesson;
  c.grade = gradeOf(c.northStar.target ? c.northStar.actual / c.northStar.target : 0);
  save(campaigns);
  res.json({ ok: true, campaign: c });
});

app.listen(PORT, () => {
  console.log(`Campaign HQ on http://localhost:${PORT}`);
});
