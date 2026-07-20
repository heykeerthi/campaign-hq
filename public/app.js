/* CAMPAIGN HQ — client */

const $ = (s, el = document) => el.querySelector(s);
const view = $("#view");
let STATE = { campaigns: [], stages: [], objectives: [] };
let current = "portfolio";

const OBJ_COLORS = { launch: "#0071E3", awareness: "#32ADE6", community: "#34C759", acquisition: "#AF52DE" };
const OBJ_LABEL = { launch: "Launch", awareness: "Awareness", community: "Community", acquisition: "Acquisition" };
const GATE_ORDER = ["brief", "concept", "production", "approval", "live", "wrap"];

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (n) => Number(n).toLocaleString("en-US", { maximumFractionDigits: 1 });
const money = (n) => "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 });
const days = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
const today = () => new Date().toISOString().slice(0, 10);

// display a metric value, currency-aware ($ prefixes, everything else suffixes)
const mfmt = (v, unit) => (unit === "$" ? "$" + fmt(v) : fmt(v) + (unit || ""));
// attainment 0..1+, direction-aware: "down" metrics (cost, CAC) are better when lower
function matt(m) {
  const a = Number(m.actual), t = Number(m.target);
  if (!t) return 0;
  return m.dir === "down" ? (a ? t / a : 0) : a / t;
}

function attainment(c) { return matt(c.northStar); }

// expected progress through the live window, 0..1
function expected(c) {
  const t = today();
  if (t <= c.launchDate) return 0;
  if (t >= c.endDate) return 1;
  return days(c.launchDate, t) / Math.max(1, days(c.launchDate, c.endDate));
}

// health: live campaigns → attainment vs expected pace; pre-launch → gate slippage
function health(c) {
  if (c.stage === "wrapped") return null;
  if (c.stage === "live") {
    const exp = expected(c);
    if (exp < 0.15) return "ok"; // too early to judge
    const ratio = attainment(c) / exp;
    return ratio >= 0.85 ? "ok" : ratio >= 0.5 ? "warn" : "bad";
  }
  let slip = 0;
  for (const g of GATE_ORDER) {
    const gate = c.gates[g];
    if (!gate?.plan) continue;
    if (gate.actual) slip = Math.max(slip, days(gate.plan, gate.actual));
    else if (gate.plan < today() && GATE_ORDER.indexOf(g) <= GATE_ORDER.indexOf(c.stage === "live" ? "live" : c.stage))
      slip = Math.max(slip, days(gate.plan, today()));
  }
  return slip <= 0 ? "ok" : slip <= 5 ? "warn" : "bad";
}

const HEALTH_LABEL = { ok: "On plan", warn: "Drifting", bad: "Off track" };

async function api(path, body) {
  const res = await fetch(path, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : undefined);
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

async function refresh() {
  STATE = await api("/api/state");
}

/* ---------- portfolio ---------- */

function renderPortfolio() {
  const active = STATE.campaigns.filter((c) => c.stage !== "wrapped");
  const onPlan = active.filter((c) => health(c) === "ok").length;
  const budget = active.reduce((s, c) => s + c.budget, 0);
  const spend = active.reduce((s, c) => s + c.spend, 0);

  const mix = {};
  for (const c of active) mix[c.objective] = (mix[c.objective] || 0) + 1;
  const mixBar = Object.entries(mix).map(([o, n]) =>
    `<i style="width:${(n / active.length) * 100}%;background:${OBJ_COLORS[o]}"></i>`).join("");
  const mixLeg = Object.entries(mix).map(([o, n]) =>
    `<span style="color:${OBJ_COLORS[o]}">${OBJ_LABEL[o]} <b>${n}</b></span>`).join("");

  const groups = {};
  for (const c of active) (groups[c.product] ||= []).push(c);

  view.innerHTML = `
    <div class="brief-banner" id="briefBanner">
      <div class="bb-head">This week across the portfolio</div>
      <div class="bb-body">Reading the numbers…</div>
    </div>
    <div class="strip">
      <div class="cell"><div class="k">${active.length}</div><div class="l">Active campaigns</div></div>
      <div class="cell"><div class="k">${active.length ? Math.round((onPlan / active.length) * 100) : 0}%</div><div class="l">On plan</div></div>
      <div class="cell"><div class="k">${money(spend)} <span style="color:var(--faint);font-size:14px">/ ${money(budget)}</span></div><div class="l">Spend vs budget</div></div>
      <div class="cell"><div class="l" style="margin-top:0">Portfolio mix</div><div class="mixbar">${mixBar}</div><div class="mixleg">${mixLeg}</div></div>
    </div>
    ${Object.entries(groups).map(([product, cs]) => `
      <div class="pgroup">
        <h3>${esc(product)}</h3>
        <div class="cards">${cs.map(cardHTML).join("")}</div>
      </div>`).join("")}
  `;
  view.querySelectorAll(".card").forEach((el) =>
    el.addEventListener("click", () => renderRoom(el.dataset.id)));
  loadBrief();
}

async function loadBrief() {
  const el = $("#briefBanner");
  if (!el) return;
  try {
    const b = await api("/api/brief");
    const body = b.ai
      ? `<p>${esc(b.ai)}</p>`
      : `<p class="bb-headline">${esc(b.headline)}</p><ul>${b.bullets.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
    el.innerHTML = `<div class="bb-head">This week across the portfolio${b.aiOn ? ` <span class="bb-tag">AI brief</span>` : ""}</div><div class="bb-body">${body}</div>`;
  } catch {
    el.remove();
  }
}

function cardHTML(c) {
  const h = health(c);
  const att = attainment(c);
  const pre = c.stage !== "live";
  const countdown = pre
    ? `T−${Math.max(0, days(today(), c.launchDate))} to launch`
    : `Day ${days(c.launchDate, today())} of ${days(c.launchDate, c.endDate)}`;
  return `
    <div class="card" data-id="${c.id}">
      <div class="row1"><h4>${esc(c.name)}</h4><span class="health h-${h}" title="${HEALTH_LABEL[h]}"></span></div>
      <div class="meta">${OBJ_LABEL[c.objective]} · ${esc(c.owner)} · ${countdown}</div>
      <div class="ns">
        <div class="nsl"><span>${esc(c.northStar.label)}</span>
        <span>${pre ? "Pre-launch" : `${mfmt(c.northStar.actual, c.northStar.unit)} / ${mfmt(c.northStar.target, c.northStar.unit)}`}</span></div>
        <div class="meter"><i style="width:${Math.min(100, att * 100)}%"></i>${c.stage === "live" ? `<span class="tgt" style="left:${expected(c) * 100}%" title="where the plan says you should be"></span>` : ""}</div>
      </div>
      <div class="foot"><span>Stage: ${c.stage[0].toUpperCase() + c.stage.slice(1)}</span><span>${HEALTH_LABEL[h]}</span></div>
      ${(() => {
        const top = nextMoves(c).filter((m) => m.urgency !== "context")[0];
        return top ? `<div class="card-move">→ ${esc(top.move)}</div>` : "";
      })()}
    </div>`;
}

/* ---------- next moves: strategy from the KPI pattern, not just status ---------- */

// what kind of metric is this? decides what kind of move fixes it
function classifyMetric(m) {
  const l = (m.label || "").toLowerCase();
  if (m.dir === "down" || /\bcost|cac\b|cpl|cpa|spend per/.test(l)) return "cost";
  if (/retention|retained|active at|day.?30|churn/.test(l)) return "retention";
  if (m.unit === "%" || /rate|conversion|ctr|activation/.test(l)) return "efficiency";
  return "volume";
}

// most relevant graded lesson: same objective first, then same product
function findPrecedent(c) {
  const wrapped = STATE.campaigns.filter((x) => x.stage === "wrapped" && x.id !== c.id && x.lesson);
  return wrapped.find((x) => x.objective === c.objective) || wrapped.find((x) => x.product === c.product) || null;
}

const URGENCY_RANK = { now: 0, week: 1, date: 2, context: 3 };
const URGENCY_LABEL = { now: "Now", week: "This week", date: "Deadline", context: "Precedent" };

function nextMoves(c) {
  const t = today();
  const out = [];

  // pre-launch: the only strategy that matters is protecting the date
  if (c.stage !== "live" && c.stage !== "wrapped") {
    const order = ["brief", "concept", "production", "approval", "live"];
    const late = order.find((g) => c.gates[g]?.plan && !c.gates[g].actual && c.gates[g].plan < t);
    if (late) {
      const d = days(c.gates[late].plan, t);
      out.push({ urgency: "now", move: `Unblock ${late} — it's ${d} day${d === 1 ? "" : "s"} late`, why: `Launch is ${c.launchDate}; every day lost here comes out of the live window, not the calendar.` });
    }
    const prec = findPrecedent(c);
    if (prec) out.push({ urgency: "context", move: `Steal from ${prec.name} (Grade ${prec.grade})`, why: prec.lesson });
    return out.slice(0, 3);
  }
  if (c.stage === "wrapped") return out;

  const elapsed = Math.max(1, days(c.launchDate, t));
  const left = Math.max(0, days(t, c.endDate));
  const ns = c.northStar;

  if (ns.dir !== "down" && ns.target > 0 && left > 0) {
    const remaining = Math.max(0, ns.target - ns.actual);
    const pace = ns.actual / elapsed;                 // achieved per day
    const reqPace = remaining / left;                 // needed per day from today
    if (remaining > 0 && reqPace > pace * 1.15) {
      const mult = pace > 0 ? reqPace / pace : Infinity;
      out.push({
        urgency: mult > 2 ? "now" : "week",
        move: mult === Infinity ? "Get the first results on the board" : `Find ${fmt(mult)}× your current daily rate — or reset the target`,
        why: `Hitting ${mfmt(ns.target, ns.unit)} now needs ${fmt(Math.ceil(reqPace))}/day; the run so far averages ${fmt(Math.round(pace))}/day.`
      });
      // the date after which even 2× the achieved pace can't close the gap
      if (pace > 0) {
        const daysNeededAt2x = Math.ceil(remaining / (2 * pace));
        const decideBy = new Date(new Date(c.endDate) - daysNeededAt2x * 86400000).toISOString().slice(0, 10);
        if (decideBy > t) out.push({ urgency: "date", move: `Decide by ${decideBy}`, why: `After that, even doubling your pace can't reach the target — the choice becomes reset it or accept the miss.` });
      }
      // can the gap still be bought at the achieved cost?
      if (c.spend > 0 && ns.actual > 0) {
        const unitCost = c.spend / ns.actual;
        const gapCost = remaining * unitCost;
        const remBudget = c.budget - c.spend;
        if (gapCost > remBudget * 1.2) {
          out.push({ urgency: "now", move: "Find a cheaper channel — the current plan can't be bought", why: `Results have cost ${money(unitCost)} each so far; the remaining gap costs ~${money(gapCost)} and you have ${money(remBudget)} left.` });
        }
      }
    } else if (expected(c) > 0.15 && attainment(c) / expected(c) >= 1.1 && c.budget - c.spend > 0) {
      out.push({ urgency: "week", move: "Scale what's working — momentum decays", why: `You're ahead of plan with ${money(c.budget - c.spend)} unspent. The winning channel is cheapest right now.` });
    }
  }

  // the weakest driver decides what KIND of problem this is
  const ranked = c.drivers.map((d) => ({ d, a: matt(d), cls: classifyMetric(d) })).sort((x, y) => x.a - y.a);
  const w = ranked[0];
  if (w && w.a < 0.85) {
    const pct = Math.round(w.a * 100);
    const MOVES = {
      volume: ["Buy reach, not polish", `"${w.d.label}" is the bottleneck (${pct}% of target) while later steps hold up — that's a distribution problem. More channels and spend at the top; creative isn't the constraint yet.`],
      efficiency: ["Fix the conversion step before buying more traffic", `"${w.d.label}" is at ${pct}% of target — demand is arriving and leaking at this step. More reach right now just pays for a bigger leak.`],
      cost: ["Rebalance toward the cheaper channel", `"${w.d.label}" is missing its target — you're buying results at the wrong price. Fix the mix before you scale it.`],
      retention: ["Pause acquisition — fix the leak first", `"${w.d.label}" is at ${pct}% of target. You're filling a leaky bucket; every new user bought before this holds is money down the drain.`]
    };
    const [move, why] = MOVES[w.cls];
    out.push({ urgency: w.a < 0.5 ? "now" : "week", move, why });
  }

  const prec = findPrecedent(c);
  if (prec) out.push({ urgency: "context", move: `Steal from ${prec.name} (Grade ${prec.grade})`, why: prec.lesson });

  out.sort((a, b) => URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency]);
  return out.slice(0, 3);
}

/* ---------- campaign room ---------- */

function autoBrief(c) {
  if (c.stage !== "live") {
    const nextGate = GATE_ORDER.find((g) => c.gates[g]?.plan && !c.gates[g].actual);
    const slipped = nextGate && c.gates[nextGate].plan < today();
    return `<b>${esc(c.name)}</b> is in <b>${c.stage}</b>. Next gate: <b>${nextGate || "live"}</b>${nextGate ? ` planned ${c.gates[nextGate].plan}` : ""}${slipped ? ` — <b>already ${days(c.gates[nextGate].plan, today())} days late; unblock it this week</b>` : ""}. Launch ${c.launchDate}.`;
  }
  const att = attainment(c), exp = expected(c);
  const pace = exp > 0 ? att / exp : 1;
  const paceWord = pace >= 1.1 ? "ahead of plan" : pace >= 0.85 ? "on plan" : pace >= 0.5 ? "behind plan" : "badly behind plan";
  const lag = [...c.drivers].map((d) => ({ d, a: matt(d) })).sort((x, y) => x.a - y.a)[0];
  const spendPace = c.budget ? (c.spend / c.budget) / Math.max(exp, 0.01) : 0;
  const spendWord = spendPace > 1.2 ? "overspending vs pace" : spendPace < 0.6 ? "underspending vs pace" : "spend on pace";
  return `<b>${esc(c.name)}</b> is <b>${paceWord}</b>: north star at ${Math.round(att * 100)}% of target with ${Math.round(exp * 100)}% of the window gone. ` +
    (lag ? `Weakest driver: <b>${esc(lag.d.label)}</b> at ${Math.round(lag.a * 100)}% of target. ` : "") +
    `Budget: ${money(c.spend)} of ${money(c.budget)} (<b>${spendWord}</b>).` +
    (pace < 0.85 ? ` Decide this week: fix the weakest driver or reset the target — don't ride a red number quietly.` : "");
}

function gateHTML(c, g) {
  const gate = c.gates[g] || {};
  const isNow = (c.stage === g) || (g === "live" && c.stage === "live") || (g === "wrap" && c.stage === "wrapped");
  const done = !!gate.actual;
  const slip = gate.plan && gate.actual ? days(gate.plan, gate.actual) : 0;
  return `
    <div class="gate mono ${done ? "done" : ""} ${isNow ? "now" : ""}">
      <div class="gname">${g[0].toUpperCase() + g.slice(1)}</div>
      <div class="gdates">
        <div class="plan">Plan ${gate.plan || "—"}</div>
        ${done
          ? `<div class="actual">Done ${gate.actual}${slip > 0 ? ` <span class="slip">+${slip}d</span>` : ""}</div>`
          : `<div class="pending">${gate.plan && gate.plan < today() ? `<span class="slip">Late +${days(gate.plan, today())}d</span>` : "Pending"}</div>`}
      </div>
    </div>`;
}

function kpiHTML(c, m, isNorth, idx) {
  const att = matt(m);
  const cls = att >= 0.85 ? "good" : att >= 0.5 ? "mid" : "low";
  return `
    <div class="kpi ${isNorth ? "north" : ""}">
      <div class="kl">${isNorth ? "North star · " : ""}${esc(m.label)}${m.dir === "down" ? " <span style='color:var(--faint)'>(lower is better)</span>" : ""}</div>
      <div class="kv">${mfmt(m.actual, m.unit)}</div>
      <div class="kt">Target ${mfmt(m.target, m.unit)}</div>
      <div class="meter"><i style="width:${Math.min(100, att * 100)}%"></i></div>
      <div class="pct mono ${cls}">${Math.round(att * 100)}% of target</div>
      <div style="margin-top:10px"><button class="btn mono upd" data-which="${isNorth ? "northStar" : "driver"}" data-index="${idx ?? ""}" style="padding:6px 12px;font-size:12px">Update</button></div>
    </div>`;
}

function renderRoom(id) {
  const c = STATE.campaigns.find((x) => x.id === id);
  if (!c) return renderPortfolio();
  const h = health(c);
  view.innerHTML = `
    <button class="back">‹ Back to portfolio</button>
    <div class="room-head">
      <div>
        <h2>${esc(c.name)}</h2>
        <div class="meta">${esc(c.product)} · ${OBJ_LABEL[c.objective]} · Owner ${esc(c.owner)} · ${c.launchDate} → ${c.endDate}
        ${c.stage !== "wrapped" ? `· <span style="color:var(--${h === "ok" ? "ok" : h === "warn" ? "warn" : "bad"})">${HEALTH_LABEL[h]}</span>` : `· <span class="g-${c.grade}">Grade ${c.grade}</span>`}</div>
      </div>
      <div class="roombtns">
        ${c.stage !== "wrapped" && c.stage !== "live" ? `<button class="btn" id="advBtn">Advance stage</button>` : ""}
        ${c.stage === "live" ? `<button class="btn" id="wrapBtn">Wrap &amp; grade</button>` : ""}
        ${c.stage !== "wrapped" ? `<button class="btn" id="spendBtn">Update spend</button>` : ""}
        <button class="btn" id="copyBtn">Copy summary</button>
      </div>
    </div>

    <div class="panel"><h3>This week's read</h3><div class="brief">${autoBrief(c)}</div></div>

    ${(() => {
      const moves = nextMoves(c);
      if (!moves.length) return "";
      return `<div class="panel"><h3>Next moves — what the numbers say to do</h3>
        <ol class="moves">${moves.map((m) => `
          <li><span class="mv ${m.urgency}">${URGENCY_LABEL[m.urgency]}</span>
          <div><b>${esc(m.move)}</b><p>${esc(m.why)}</p></div></li>`).join("")}</ol></div>`;
    })()}

    <div class="panel"><h3>Timeline · plan vs actual</h3>
      <div class="gates">${GATE_ORDER.map((g) => gateHTML(c, g)).join("")}</div></div>

    <div class="panel"><h3>Metrics — <span>the tick marks where the plan says you should be today</span></h3>
      <div class="kpis">${kpiHTML(c, c.northStar, true)}${c.drivers.map((d, i) => kpiHTML(c, d, false, i)).join("")}</div></div>

    <div class="panel"><h3>Deliverables</h3>
      ${c.assets.length ? `<table class="assets">${c.assets.map((a, i) => `
        <tr><td>${esc(a.name)}</td><td class="atype">${esc(a.type)}</td>
        <td><span class="chip ${esc(a.state)}">${esc(a.state)}</span></td>
        <td style="text-align:right"><button class="btn ast" data-index="${i}" style="padding:5px 11px;font-size:12px">Next state</button></td></tr>`).join("")}</table>`
      : `<div class="hint">No assets yet.</div>`}
      <div class="dform"><input id="assetName" placeholder="add an asset — name…" /><button class="btn" id="assetAdd">Add</button></div>
    </div>

    <div class="panel"><h3>Decisions — what changed and why</h3>
      <ul class="dlog">${c.decisions.length ? c.decisions.map((d) => `<li><span class="dd">${d.date}</span><span>${esc(d.text)}</span></li>`).join("") : `<li><span class="hint">No decisions logged — if a call mattered, it goes here.</span></li>`}</ul>
      ${c.stage !== "wrapped" ? `<div class="dform"><input id="decText" placeholder="log a decision — what did you change and why…" /><button class="btn" id="decAdd">Log</button></div>` : ""}
    </div>

    ${c.stage === "wrapped" ? `<div class="panel"><h3>The lesson</h3><div class="brief">${esc(c.lesson)}</div></div>` : ""}
  `;

  $(".back").addEventListener("click", () => { current = "portfolio"; renderPortfolio(); });

  $("#copyBtn")?.addEventListener("click", async (e) => {
    try {
      await navigator.clipboard.writeText(campaignSummary(c));
      e.target.textContent = "Copied ✓";
      setTimeout(() => (e.target.textContent = "Copy summary"), 1600);
    } catch { alert(campaignSummary(c)); }
  });

  view.querySelectorAll(".upd").forEach((b) => b.addEventListener("click", async () => {
    const which = b.dataset.which;
    const label = which === "northStar" ? c.northStar.label : c.drivers[b.dataset.index].label;
    const val = prompt(`New actual value for "${label}":`);
    if (val === null || val === "") return;
    await api(`/api/campaigns/${c.id}/metric`, { which, index: Number(b.dataset.index), actual: Number(val) });
    await refresh(); renderRoom(c.id);
  }));

  $("#spendBtn")?.addEventListener("click", async () => {
    const val = prompt(`Spend to date (budget ${money(c.budget)}):`, c.spend);
    if (val === null) return;
    await api(`/api/campaigns/${c.id}/metric`, { spend: Number(val) });
    await refresh(); renderRoom(c.id);
  });

  $("#advBtn")?.addEventListener("click", async () => {
    await api(`/api/campaigns/${c.id}/advance`, {});
    await refresh(); renderRoom(c.id);
  });

  $("#wrapBtn")?.addEventListener("click", async () => {
    const lesson = prompt('One lesson, starting with "KEEP" or "KILL" — the wrap is refused without a verdict:');
    if (!lesson) return;
    try {
      await api(`/api/campaigns/${c.id}/wrap`, { lesson });
      await refresh(); renderRoom(c.id);
    } catch (e) { alert((e.errors || ["Error"]).join("\n")); }
  });

  $("#decAdd")?.addEventListener("click", async () => {
    const text = $("#decText").value.trim();
    if (!text) return;
    await api(`/api/campaigns/${c.id}/decision`, { text });
    await refresh(); renderRoom(c.id);
  });

  $("#assetAdd")?.addEventListener("click", async () => {
    const name = $("#assetName").value.trim();
    if (!name) return;
    await api(`/api/campaigns/${c.id}/asset`, { name });
    await refresh(); renderRoom(c.id);
  });

  view.querySelectorAll(".ast").forEach((b) => b.addEventListener("click", async () => {
    const states = ["draft", "review", "legal", "scheduled", "live"];
    const cur = c.assets[b.dataset.index].state;
    const next = states[(states.indexOf(cur) + 1) % states.length];
    await api(`/api/campaigns/${c.id}/asset`, { index: Number(b.dataset.index), state: next });
    await refresh(); renderRoom(c.id);
  }));
}

/* ---------- shareable summary ---------- */

function campaignSummary(c) {
  const pct = (m) => Math.round(matt(m) * 100);
  const L = [];
  L.push(`${c.name} — ${c.product} · ${OBJ_LABEL[c.objective]}`);
  L.push(`${c.launchDate} → ${c.endDate}` + (c.stage === "wrapped" ? ` · Grade ${c.grade}` : ` · ${HEALTH_LABEL[health(c)]}`));
  L.push("");
  L.push(`North star — ${c.northStar.label}: ${mfmt(c.northStar.actual, c.northStar.unit)} of ${mfmt(c.northStar.target, c.northStar.unit)} (${pct(c.northStar)}%)`);
  for (const d of c.drivers) L.push(`  · ${d.label}: ${mfmt(d.actual, d.unit)} of ${mfmt(d.target, d.unit)} (${pct(d)}%)`);
  L.push("");
  L.push(`Spend: ${money(c.spend)} of ${money(c.budget)}`);
  if (c.decisions.length) {
    L.push("");
    L.push("Key decisions:");
    for (const d of c.decisions) L.push(`  ${d.date} — ${d.text}`);
  }
  if (c.lesson) { L.push(""); L.push(`Lesson: ${c.lesson}`); }
  L.push("");
  L.push("— built in Campaign HQ");
  return L.join("\n");
}

/* ---------- archive ---------- */

function renderArchive() {
  const wrapped = STATE.campaigns.filter((c) => c.stage === "wrapped");
  const products = [...new Set(wrapped.map((c) => c.product))];
  view.innerHTML = `
    <div class="filters">
      <select id="fProd"><option value="">All products</option>${products.map((p) => `<option>${esc(p)}</option>`).join("")}</select>
      <select id="fObj"><option value="">All objectives</option>${STATE.objectives.map((o) => `<option value="${o}">${OBJ_LABEL[o]}</option>`).join("")}</select>
      <button class="btn" id="csvBtn" style="margin-left:auto">Export CSV</button>
    </div>
    <table class="arch"><thead><tr>
      <th>Campaign</th><th>Product</th><th>Objective</th><th>Window</th><th>Spend</th><th>North star</th><th>Grade</th><th>Lesson</th>
    </tr></thead><tbody id="archBody"></tbody></table>`;

  const draw = () => {
    const fp = $("#fProd").value, fo = $("#fObj").value;
    const rows = wrapped.filter((c) => (!fp || c.product === fp) && (!fo || c.objective === fo));
    $("#archBody").innerHTML = rows.map((c) => `
      <tr>
        <td style="cursor:pointer;font-weight:600" data-id="${c.id}">${esc(c.name)}</td>
        <td style="color:var(--dim)">${esc(c.product)}</td>
        <td style="color:${OBJ_COLORS[c.objective]}">${OBJ_LABEL[c.objective]}</td>
        <td style="color:var(--faint)">${c.launchDate} → ${c.endDate}</td>
        <td>${money(c.spend)}</td>
        <td>${mfmt(c.northStar.actual, c.northStar.unit)} / ${mfmt(c.northStar.target, c.northStar.unit)}</td>
        <td><span class="gr g-${c.grade}">${c.grade}</span></td>
        <td class="lesson">${esc(c.lesson || "")}</td>
      </tr>`).join("") || `<tr><td colspan="8" class="hint" style="padding:20px 14px">Nothing wrapped yet under these filters.</td></tr>`;
    $("#archBody").querySelectorAll("[data-id]").forEach((el) =>
      el.addEventListener("click", () => renderRoom(el.dataset.id)));
  };
  $("#fProd").addEventListener("change", draw);
  $("#fObj").addEventListener("change", draw);
  $("#csvBtn").addEventListener("click", () => {
    const fp = $("#fProd").value, fo = $("#fObj").value;
    const rows = wrapped.filter((c) => (!fp || c.product === fp) && (!fo || c.objective === fo));
    const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const head = ["Campaign", "Product", "Objective", "Launch", "End", "Spend", "North star", "Target", "Actual", "Attainment %", "Grade", "Lesson"];
    const lines = [head.map(cell).join(",")];
    for (const c of rows) {
      const pct = c.northStar.target ? Math.round((c.northStar.actual / c.northStar.target) * 100) : 0;
      lines.push([c.name, c.product, OBJ_LABEL[c.objective], c.launchDate, c.endDate, c.spend,
        c.northStar.label, c.northStar.target, c.northStar.actual, pct, c.grade, c.lesson].map(cell).join(","));
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "campaign-hq-past-campaigns.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  });
  draw();
}

/* ---------- product lens ---------- */

function renderLens() {
  const products = [...new Set(STATE.campaigns.map((c) => c.product))];
  const all = STATE.campaigns;
  const min = all.reduce((m, c) => (c.launchDate < m ? c.launchDate : m), "9999");
  const max = all.reduce((m, c) => (c.endDate > m ? c.endDate : m), "0000");
  const span = Math.max(1, days(min, max));

  view.innerHTML = `<div class="lensgrid">${products.map((p) => {
    const cs = all.filter((c) => c.product === p).sort((a, b) => a.launchDate.localeCompare(b.launchDate));
    const graded = cs.filter((c) => c.grade);
    const gpa = graded.length
      ? (graded.reduce((s, c) => s + ({ A: 4, B: 3, C: 2, D: 1, F: 0 }[c.grade]), 0) / graded.length).toFixed(1)
      : "—";
    return `
      <div class="lens">
        <h4>${esc(p)} <span class="avg">${cs.length} campaign${cs.length === 1 ? "" : "s"} · GPA ${gpa}</span></h4>
        <div class="lensbar">${cs.map((c) => `<i style="left:${(days(min, c.launchDate) / span) * 100}%;width:${Math.max(1.5, (days(c.launchDate, c.endDate) / span) * 100)}%" title="${esc(c.name)}"></i>`).join("")}</div>
        <div class="lenscap"><span>${min}</span><span>Campaign windows on the shared timeline</span><span>${max}</span></div>
        <div class="lensrows">${cs.map((c) => `
          <div class="lensrow">
            <span class="nm" style="cursor:pointer" data-id="${c.id}">${esc(c.name)}</span>
            <span style="color:${OBJ_COLORS[c.objective]}">${OBJ_LABEL[c.objective]}</span>
            <span class="win">${c.launchDate.slice(0, 7)}</span>
            <span>${c.grade ? `<b class="g-${c.grade}">${c.grade}</b>` : `<span style="color:var(--faint)">${c.stage[0].toUpperCase() + c.stage.slice(1)}</span>`}</span>
          </div>`).join("")}</div>
      </div>`;
  }).join("")}</div>`;
  view.querySelectorAll("[data-id]").forEach((el) =>
    el.addEventListener("click", () => renderRoom(el.dataset.id)));
}

/* ---------- new campaign ---------- */

function renderNew() {
  const drv = (n) => `
    <div class="drv">
      <div class="field"><label>Driver ${n}${n === 1 ? "" : " (optional)"}</label><input data-d="label${n}" placeholder="${n === 1 ? "e.g. website visits" : ""}" /></div>
      <div class="field"><label>Target</label><input data-d="target${n}" type="number" /></div>
      <div class="field"><label>Unit</label><input data-d="unit${n}" placeholder="%, $, or blank" /></div>
    </div>`;
  view.innerHTML = `
    <div class="panel" style="margin-top:0">
      <h3>New campaign — every campaign needs a target to enter</h3>
      <div class="formgrid">
        <div class="field"><label>Campaign name</label><input id="nName" placeholder="e.g. Spring App Launch" /></div>
        <div class="field"><label>Product</label><input id="nProduct" placeholder="e.g. Mobile App" /></div>
        <div class="field"><label>Objective</label><select id="nObjective">${STATE.objectives.map((o) => `<option value="${o}">${OBJ_LABEL[o]}</option>`).join("")}</select></div>
        <div class="field"><label>Owner (initials)</label><input id="nOwner" maxlength="3" placeholder="KN" /></div>
        <div class="field"><label>Budget ($)</label><input id="nBudget" type="number" /></div>
        <div class="field"><label>Launch date</label><input id="nLaunch" type="date" /></div>
        <div class="field"><label>End date</label><input id="nEnd" type="date" /></div>
        <div class="fsec">North star — the one number this campaign exists to move</div>
        <div class="field"><label>Metric</label><input id="nsLabel" placeholder="e.g. new signups — not impressions" /></div>
        <div class="field" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
          <div class="field"><label>Target</label><input id="nsTarget" type="number" /></div>
          <div class="field"><label>Unit</label><input id="nsUnit" placeholder="%, $, or blank" /></div>
        </div>
        <div class="fsec">Drivers — the metrics that move the north star. Up to four.</div>
        ${drv(1)}${drv(2)}${drv(3)}${drv(4)}
      </div>
      <div class="errors" id="nErrors"></div>
      <div class="submitrow">
        <button class="btn primary" id="nSubmit">Add campaign</button>
        <span class="hint">A campaign with no real target — impressions only — is turned away.</span>
      </div>
    </div>`;

  $("#nSubmit").addEventListener("click", async () => {
    const drivers = [1, 2, 3, 4].map((n) => ({
      label: view.querySelector(`[data-d=label${n}]`).value,
      target: view.querySelector(`[data-d=target${n}]`).value,
      unit: view.querySelector(`[data-d=unit${n}]`).value
    }));
    const body = {
      name: $("#nName").value, product: $("#nProduct").value,
      objective: $("#nObjective").value, owner: $("#nOwner").value,
      budget: $("#nBudget").value, launchDate: $("#nLaunch").value, endDate: $("#nEnd").value,
      northStar: { label: $("#nsLabel").value, target: $("#nsTarget").value, unit: $("#nsUnit").value },
      drivers, today: today()
    };
    try {
      const { campaign } = await api("/api/campaigns", body);
      await refresh();
      setTab("portfolio");
      renderRoom(campaign.id);
    } catch (e) {
      const el = $("#nErrors");
      el.innerHTML = (e.errors || ["Something went wrong."]).map(esc).join("<br>");
      el.classList.add("show");
    }
  });
}

/* ---------- tabs ---------- */

const RENDER = { portfolio: renderPortfolio, archive: renderArchive, lens: renderLens };

function setTab(name) {
  current = name;
  document.querySelectorAll(".tab[data-view]").forEach((t) =>
    t.classList.toggle("active", t.dataset.view === name));
}

document.querySelectorAll(".tab[data-view]").forEach((t) =>
  t.addEventListener("click", async () => { setTab(t.dataset.view); await refresh(); RENDER[t.dataset.view](); }));

$("#newBtn").addEventListener("click", () => {
  document.querySelectorAll(".tab[data-view]").forEach((t) => t.classList.remove("active"));
  renderNew();
});

refresh().then(() => renderPortfolio());
