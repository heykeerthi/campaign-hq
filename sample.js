// Seed data — a fictional consumer app company so the demo carries no fake
// numbers on a real brand. Products and campaigns are the kind any marketer
// recognizes at a glance. "Today" is assumed ≈ mid-July 2026.

export const SEED = [
  {
    id: "spring-app-launch",
    name: "Spring App Launch",
    product: "Mobile App",
    objective: "launch",
    owner: "KN",
    budget: 60000,
    spend: 21500,
    launchDate: "2026-07-01",
    endDate: "2026-08-15",
    stage: "live",
    gates: {
      brief:      { plan: "2026-05-25", actual: "2026-05-26" },
      concept:    { plan: "2026-06-05", actual: "2026-06-05" },
      production: { plan: "2026-06-20", actual: "2026-06-22" },
      approval:   { plan: "2026-06-27", actual: "2026-06-28" },
      live:       { plan: "2026-07-01", actual: "2026-07-01" },
      wrap:       { plan: "2026-08-18", actual: null }
    },
    northStar: { label: "New signups", unit: "", target: 50000, actual: 16800 },
    drivers: [
      { label: "Website visits", unit: "", target: 300000, actual: 104000 },
      { label: "Install rate", unit: "%", target: 6, actual: 6.4 },
      { label: "Press mentions", unit: "", target: 20, actual: 9 },
      { label: "Day-1 activation", unit: "%", target: 45, actual: 41 }
    ],
    assets: [
      { name: "Launch film 60s", type: "video", state: "live" },
      { name: "App Store screenshots refresh", type: "design", state: "live" },
      { name: "Founder launch thread", type: "social", state: "live" },
      { name: "Email announce ×3", type: "email", state: "review" }
    ],
    decisions: [
      { date: "2026-07-03", text: "Cut paid social 30% — organic launch thread outperforming ads on cost per install." },
      { date: "2026-07-09", text: "Press slower than planned; pushed the founder to 3 podcast pre-briefs this week." }
    ],
    lesson: null, grade: null
  },
  {
    id: "referral-program",
    name: "Referral Program",
    product: "Mobile App",
    objective: "acquisition",
    owner: "KN",
    budget: 45000,
    spend: 28000,
    launchDate: "2026-06-20",
    endDate: "2026-08-01",
    stage: "live",
    gates: {
      brief:      { plan: "2026-05-15", actual: "2026-05-15" },
      concept:    { plan: "2026-05-28", actual: "2026-06-02" },
      production: { plan: "2026-06-10", actual: "2026-06-13" },
      approval:   { plan: "2026-06-16", actual: "2026-06-18" },
      live:       { plan: "2026-06-20", actual: "2026-06-20" },
      wrap:       { plan: "2026-08-04", actual: null }
    },
    northStar: { label: "Referred signups", unit: "", target: 12000, actual: 4200 },
    drivers: [
      { label: "Cost per signup", unit: "$", dir: "down", target: 8, actual: 11 },
      { label: "Invite → signup rate", unit: "%", target: 20, actual: 14 },
      { label: "Referral share of signups", unit: "%", target: 25, actual: 18 }
    ],
    assets: [
      { name: "Invite flow redesign", type: "product", state: "live" },
      { name: "\"Give a month, get a month\" creative", type: "design", state: "live" },
      { name: "Reminder push series", type: "product", state: "review" }
    ],
    decisions: [
      { date: "2026-06-30", text: "Reward too small to move people; testing double-sided credit next week." },
      { date: "2026-07-08", text: "Invite→signup dropping off on the share screen — simplifying to one tap." }
    ],
    lesson: null, grade: null
  },
  {
    id: "creator-collabs",
    name: "Creator Collabs",
    product: "Mobile App",
    objective: "community",
    owner: "AL",
    budget: 30000,
    spend: 4000,
    launchDate: "2026-08-01",
    endDate: "2026-10-01",
    stage: "production",
    gates: {
      brief:      { plan: "2026-06-20", actual: "2026-06-20" },
      concept:    { plan: "2026-07-01", actual: "2026-07-03" },
      production: { plan: "2026-07-14", actual: null },
      approval:   { plan: "2026-07-24", actual: null },
      live:       { plan: "2026-08-01", actual: null },
      wrap:       { plan: "2026-10-05", actual: null }
    },
    northStar: { label: "Creators still active at day 30", unit: "", target: 150, actual: 0 },
    drivers: [
      { label: "Creators onboarded", unit: "", target: 800, actual: 0 },
      { label: "Posts published", unit: "", target: 400, actual: 0 },
      { label: "Avg engagement per post", unit: "%", target: 4, actual: 0 }
    ],
    assets: [
      { name: "Creator brand kit", type: "design", state: "review" },
      { name: "Application landing page", type: "web", state: "draft" },
      { name: "Payout + brief template", type: "content", state: "draft" }
    ],
    decisions: [
      { date: "2026-07-10", text: "Dropped flat-fee swag; moving budget to milestone payouts so creators who stick around earn more." }
    ],
    lesson: null, grade: null
  },
  {
    id: "brand-refresh",
    name: "Brand Refresh",
    product: "Premium Subscription",
    objective: "awareness",
    owner: "KN",
    budget: 50000,
    spend: 0,
    launchDate: "2026-09-01",
    endDate: "2026-10-15",
    stage: "concept",
    gates: {
      brief:      { plan: "2026-07-06", actual: "2026-07-06" },
      concept:    { plan: "2026-07-22", actual: null },
      production: { plan: "2026-08-12", actual: null },
      approval:   { plan: "2026-08-26", actual: null },
      live:       { plan: "2026-09-01", actual: null },
      wrap:       { plan: "2026-10-19", actual: null }
    },
    northStar: { label: "Branded search lift", unit: "%", target: 30, actual: 0 },
    drivers: [
      { label: "Social reach", unit: "M", target: 8, actual: 0 },
      { label: "Engagement rate", unit: "%", target: 3.5, actual: 0 },
      { label: "Brand video views", unit: "", target: 500000, actual: 0 }
    ],
    assets: [
      { name: "Refresh creative brief", type: "content", state: "review" }
    ],
    decisions: [
      { date: "2026-07-12", text: "Holiday Sale lesson applied early: brief leads with the comparison angle, not the brand film." }
    ],
    lesson: null, grade: null
  },

  // ---- wrapped / archive ----
  {
    id: "holiday-sale-2025",
    name: "Holiday Sale 2025",
    product: "Premium Subscription",
    objective: "acquisition",
    owner: "KN",
    budget: 90000,
    spend: 86000,
    launchDate: "2025-11-15",
    endDate: "2026-01-05",
    stage: "wrapped",
    gates: {
      brief:      { plan: "2025-10-10", actual: "2025-10-10" },
      concept:    { plan: "2025-10-20", actual: "2025-10-19" },
      production: { plan: "2025-11-02", actual: "2025-11-04" },
      approval:   { plan: "2025-11-10", actual: "2025-11-10" },
      live:       { plan: "2025-11-15", actual: "2025-11-15" },
      wrap:       { plan: "2026-01-08", actual: "2026-01-07" }
    },
    northStar: { label: "New subscribers", unit: "", target: 20000, actual: 24000 },
    drivers: [
      { label: "Landing conversion", unit: "%", target: 5, actual: 6.3 },
      { label: "Cost per subscriber", unit: "$", dir: "down", target: 22, actual: 18 },
      { label: "Gift purchases", unit: "", target: 3000, actual: 5100 }
    ],
    assets: [],
    decisions: [
      { date: "2025-12-06", text: "Gift-a-year drove more new subs than the discount itself; extended it a week." }
    ],
    lesson: "KEEP — the bundle discount plus gift-a-year drove 60% of new subs; make it the spine of every holiday push.",
    grade: "A"
  },
  {
    id: "podcast-sponsorships",
    name: "Podcast Sponsorships",
    product: "Mobile App",
    objective: "awareness",
    owner: "AL",
    budget: 40000,
    spend: 40000,
    launchDate: "2026-02-01",
    endDate: "2026-04-01",
    stage: "wrapped",
    gates: {
      brief:      { plan: "2026-01-05", actual: "2026-01-05" },
      concept:    { plan: "2026-01-14", actual: "2026-01-16" },
      production: { plan: "2026-01-25", actual: "2026-01-27" },
      approval:   { plan: "2026-01-30", actual: "2026-01-31" },
      live:       { plan: "2026-02-01", actual: "2026-02-02" },
      wrap:       { plan: "2026-04-05", actual: "2026-04-04" }
    },
    northStar: { label: "Branded search lift", unit: "%", target: 25, actual: 21 },
    drivers: [
      { label: "Promo-code redemptions", unit: "", target: 6000, actual: 8200 },
      { label: "Direct traffic lift", unit: "%", target: 15, actual: 19 }
    ],
    assets: [],
    decisions: [],
    lesson: "KEEP — host-read mid-rolls beat produced ads 4:1 on branded search; renew the top 3 shows, drop the rest.",
    grade: "B"
  },
  {
    id: "points-rewards-beta",
    name: "Points Rewards Beta",
    product: "Mobile App",
    objective: "community",
    owner: "KN",
    budget: 45000,
    spend: 43000,
    launchDate: "2025-10-01",
    endDate: "2026-01-15",
    stage: "wrapped",
    gates: {
      brief:      { plan: "2025-09-01", actual: "2025-09-01" },
      concept:    { plan: "2025-09-10", actual: "2025-09-12" },
      production: { plan: "2025-09-22", actual: "2025-09-25" },
      approval:   { plan: "2025-09-28", actual: "2025-09-29" },
      live:       { plan: "2025-10-01", actual: "2025-10-01" },
      wrap:       { plan: "2026-01-18", actual: "2026-01-20" }
    },
    northStar: { label: "Members still active at day 30", unit: "", target: 5000, actual: 2100 },
    drivers: [
      { label: "Signups", unit: "", target: 30000, actual: 61000 },
      { label: "Day-30 retention", unit: "%", target: 33, actual: 8 }
    ],
    assets: [],
    decisions: [
      { date: "2025-12-04", text: "Signups 2× target but the app was dead by week 3 — reward hunters, not real users." }
    ],
    lesson: "KILL — points-for-signups pulled in reward hunters who churned fast; make day-30 retention the target, never raw signups.",
    grade: "D"
  },
  {
    id: "free-trial-revamp",
    name: "Free Trial Revamp",
    product: "Web Platform",
    objective: "acquisition",
    owner: "KN",
    budget: 35000,
    spend: 31000,
    launchDate: "2026-04-01",
    endDate: "2026-06-01",
    stage: "wrapped",
    gates: {
      brief:      { plan: "2026-03-01", actual: "2026-03-01" },
      concept:    { plan: "2026-03-10", actual: "2026-03-10" },
      production: { plan: "2026-03-22", actual: "2026-03-24" },
      approval:   { plan: "2026-03-27", actual: "2026-03-28" },
      live:       { plan: "2026-04-01", actual: "2026-04-02" },
      wrap:       { plan: "2026-06-04", actual: "2026-06-05" }
    },
    northStar: { label: "Trial → paid conversions", unit: "", target: 3000, actual: 1950 },
    drivers: [
      { label: "Trials started", unit: "", target: 12000, actual: 9400 },
      { label: "Trial → paid rate", unit: "%", target: 25, actual: 20.7 }
    ],
    assets: [],
    decisions: [
      { date: "2026-05-03", text: "Shorter 7-day trial lifted conversion rate but total trials fell — onboarding emails weren't ready." }
    ],
    lesson: "KEEP with caveat — the shorter trial lifted conversion but cut total trials; only ship it paired with a stronger onboarding email.",
    grade: "C"
  }
];
