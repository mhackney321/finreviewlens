/**
 * Generates a realistic seed dataset of mobile app reviews for FinReviewLens.
 * Produces /data/mobile-reviews.json with 165+ reviews covering all required
 * platforms, themes, ratings, segments, and edge cases.
 *
 * Run: node scripts/generate-reviews.js
 */

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_PATH = resolve(__dirname, "..", "data", "mobile-reviews.json");

const PLATFORMS = ["iOS", "Android"];
const APP_VERSIONS = ["4.8.1", "4.8.2", "4.9.0", "4.9.1", "5.0.0"];
const IOS_DEVICES = ["iPhone 15 Pro", "iPhone 15", "iPhone 14", "iPhone 14 Pro", "iPhone 13", "iPhone SE"];
const ANDROID_DEVICES = ["Pixel 8", "Pixel 8 Pro", "Pixel 7", "Galaxy S24", "Galaxy S24 Ultra", "Galaxy S23", "OnePlus 12"];
const SEGMENTS = ["Everyday Banking", "Credit Card", "Mortgage", "Wealth", "Small Business", "Student"];
const STATUSES = ["new", "reviewed", "planned", "in_progress", "shipped", "declined"];
const PRIORITIES = ["low", "medium", "high", "critical"];

const FIRST_NAMES = [
  "Alex", "Jordan", "Taylor", "Morgan", "Casey", "Riley", "Quinn", "Avery",
  "Marcus", "Sofia", "Liam", "Emma", "Noah", "Olivia", "Ethan", "Ava",
  "Mason", "Isabella", "Logan", "Mia", "Lucas", "Charlotte", "Benjamin",
  "Amelia", "Jacob", "Harper", "William", "Evelyn", "James", "Abigail",
  "Daniel", "Emily", "Henry", "Madison", "Owen", "Elizabeth", "Sebastian",
  "Sofia", "Aiden", "Avery", "Matthew", "Ella", "Samuel", "Scarlett",
  "Joseph", "Grace", "David", "Chloe", "Carter", "Victoria", "Wyatt",
  "Riley", "John", "Aria", "Jack", "Lily", "Luke", "Aubrey", "Jayden",
  "Zoe", "Dylan", "Penelope", "Grayson", "Lillian", "Levi", "Addison",
  "Isaac", "Layla", "Gabriel", "Natalie", "Julian", "Camila", "Mateo",
  "Hannah", "Anthony", "Brooklyn", "Jaxon", "Zoey", "Lincoln", "Nora",
  "Joshua", "Leah", "Christopher", "Savannah", "Andrew", "Audrey", "Theodore",
  "Claire", "Caleb", "Eleanor", "Ryan", "Skylar", "Asher", "Stella",
  "Nathan", "Hazel", "Thomas", "Ellie", "Leo", "Paisley", "Isaiah", "Aaliyah"
];

const LAST_NAMES = [
  "Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller",
  "Davis", "Rodriguez", "Martinez", "Hernandez", "Lopez", "Gonzalez", "Wilson",
  "Anderson", "Thomas", "Taylor", "Moore", "Jackson", "Martin", "Lee",
  "Perez", "Thompson", "White", "Harris", "Sanchez", "Clark", "Ramirez",
  "Lewis", "Robinson", "Walker", "Young", "Allen", "King", "Wright",
  "Scott", "Torres", "Nguyen", "Hill", "Flores", "Green", "Adams", "Nelson",
  "Baker", "Hall", "Rivera", "Campbell", "Mitchell", "Carter", "Roberts",
  "Cohen", "Patel", "Khan", "Singh", "Chen", "Wang", "Kim", "Park",
  "Tanaka", "O'Brien", "Murphy", "Kelly", "Sullivan", "Reyes", "Ortiz"
];

// Theme catalog with weighted templates. Each template has a sentiment slant.
const THEMES = [
  "login and authentication",
  "account balance accuracy",
  "transaction history",
  "deposits",
  "transfers",
  "bill pay",
  "card controls",
  "fraud alerts",
  "notifications",
  "budgeting tools",
  "credit score",
  "customer support",
  "app performance",
  "crashes and bugs",
  "biometric login",
  "mobile check deposit",
  "dark mode",
  "accessibility",
  "onboarding",
  "security and trust",
];

/**
 * Templates: { theme, rating, sentiment, titles[], bodies[] }
 * Bodies use placeholders {device}, {version}, {platform}.
 */
const TEMPLATES = [
  // login and authentication
  { theme: "login and authentication", rating: 1, sentiment: "negative",
    titles: ["Cannot log in", "Login broken after update", "Constant login loop"],
    bodies: [
      "Ever since I updated to {version}, the app refuses to log me in. I enter my password correctly and it just spins or kicks me back to the login screen. I rely on this app daily and now I'm locked out.",
      "Login is completely broken on my {device}. I get an error that says session expired the second I tap sign in. Tried reinstalling and that did not help.",
      "Two factor codes never arrive when I try to log in. I've waited 10 minutes, requested new codes, nothing. This is a serious problem when I need to check balances quickly."
    ] },
  { theme: "login and authentication", rating: 2, sentiment: "negative",
    titles: ["Login is so slow", "Why am I logged out so often"],
    bodies: [
      "The login process feels twice as slow as it used to. Even with biometrics enabled it takes 15+ seconds before I see my accounts.",
      "I get logged out multiple times per day. I understand security but the timeout is way too aggressive. Please make this configurable."
    ] },
  { theme: "login and authentication", rating: 5, sentiment: "positive",
    titles: ["Smooth sign in", "Login works flawlessly"],
    bodies: [
      "Signing in is fast and reliable. I appreciate the new device verification flow, it feels secure without being annoying.",
      "Biometric login plus the option to fall back to a passcode is exactly what I want. Great work on this flow."
    ] },

  // account balance accuracy
  { theme: "account balance accuracy", rating: 1, sentiment: "negative",
    titles: ["Wrong balance shown", "Balance is days behind"],
    bodies: [
      "The balance on the home screen does not match what's actually in my account. It's showing a balance from two days ago. I almost overdrafted because of this.",
      "Pending transactions vanish and reappear randomly. I can't tell what my real available balance is. This is unacceptable for a banking app."
    ] },
  { theme: "account balance accuracy", rating: 2, sentiment: "negative",
    titles: ["Balance updates lag", "Stale balances"],
    bodies: [
      "Balances often lag behind by several hours. A pull to refresh should not be required for something this important.",
      "Available vs current balance is confusing and they often disagree. Needs clearer labels and faster updates."
    ] },
  { theme: "account balance accuracy", rating: 4, sentiment: "positive",
    titles: ["Balances finally accurate"],
    bodies: [
      "After the {version} update, balances seem to match the website much faster. Big improvement, please keep it stable."
    ] },

  // transaction history
  { theme: "transaction history", rating: 2, sentiment: "negative",
    titles: ["Transaction history broken", "Cannot scroll back far enough"],
    bodies: [
      "I can only see 30 days of transactions in the app. The website lets me see a year. Why is the mobile version so limited?",
      "Search inside transactions does not work for merchant names with special characters. I cannot find any of my Amazon Prime Video charges."
    ] },
  { theme: "transaction history", rating: 5, sentiment: "positive",
    titles: ["Love the new transaction view"],
    bodies: [
      "The redesigned transaction history with category icons and search is fantastic. Way easier to track spending now."
    ] },

  // deposits
  { theme: "deposits", rating: 1, sentiment: "negative",
    titles: ["Deposit failed twice", "Direct deposit not showing"],
    bodies: [
      "I tried depositing a paycheck via mobile deposit on my {device} and it failed twice with no explanation. The app just said try again later.",
      "My direct deposit posted on my employer's portal hours ago but still does not show up in the app. I cannot pay rent until it appears."
    ] },
  { theme: "deposits", rating: 2, sentiment: "negative",
    titles: ["Deposit limits too low"],
    bodies: [
      "The mobile deposit limit is way too low for my paychecks. I have to make multiple deposits per pay period which is silly."
    ] },
  { theme: "deposits", rating: 5, sentiment: "positive",
    titles: ["Mobile deposit just works"],
    bodies: [
      "Mobile check deposit is a lifesaver. I have not been to a branch in over a year. Funds usually show up the next business day."
    ] },

  // transfers
  { theme: "transfers", rating: 1, sentiment: "negative",
    titles: ["Transfer stuck on processing", "Lost money in transfer"],
    bodies: [
      "I sent a transfer to my external account 3 days ago and it's still stuck on processing. Customer support has no idea where the money is.",
      "A transfer between my own accounts disappeared from one but never appeared in the other. This took 4 phone calls to resolve."
    ] },
  { theme: "transfers", rating: 3, sentiment: "neutral",
    titles: ["Transfers work but are slow"],
    bodies: [
      "Internal transfers are fine but external ACH transfers consistently take 3 business days. Competitors do this in minutes."
    ] },
  { theme: "transfers", rating: 5, sentiment: "positive",
    titles: ["Quick transfers between accounts"],
    bodies: [
      "I move money between my checking and savings constantly and it's instant. Really happy with the transfer experience inside the app."
    ] },

  // bill pay
  { theme: "bill pay", rating: 2, sentiment: "negative",
    titles: ["Bill pay calendar confusing"],
    bodies: [
      "The bill pay calendar shows scheduled payments in a way that's hard to read on a phone. Dates overlap with amounts."
    ] },
  { theme: "bill pay", rating: 4, sentiment: "positive",
    titles: ["Bill pay is reliable"],
    bodies: [
      "I pay around 12 bills a month through the app and it has not missed a payment in years. Trustworthy and reliable."
    ] },

  // card controls
  { theme: "card controls", rating: 1, sentiment: "negative",
    titles: ["Can't lock my card", "Card lock toggle does nothing"],
    bodies: [
      "I tried to lock my card after losing it and the toggle did not respond. I had to call the 1-800 number which took 25 minutes.",
      "Travel notices in the app do not actually do anything. My card was declined in another state even after I added a notice."
    ] },
  { theme: "card controls", rating: 5, sentiment: "positive",
    titles: ["Card controls saved me"],
    bodies: [
      "Locked my card from the app within seconds when I thought I lost my wallet. Fantastic feature, exactly what I need."
    ] },

  // fraud alerts
  { theme: "fraud alerts", rating: 1, sentiment: "negative",
    titles: ["No fraud alert until $400 was gone"],
    bodies: [
      "Someone made four purchases on my card before I got a single notification. By the time I got the alert there was already $400 of fraud.",
      "Fraud alerts come hours after the actual transaction. By then it's too late to stop anything."
    ] },
  { theme: "fraud alerts", rating: 2, sentiment: "mixed",
    titles: ["Too many false positives"],
    bodies: [
      "Every time I buy gas at a new station the app flags it as fraud. I get the safety angle but the false positives are exhausting."
    ] },
  { theme: "fraud alerts", rating: 5, sentiment: "positive",
    titles: ["Fraud alert caught it instantly"],
    bodies: [
      "Got an instant push the moment a sketchy charge hit my card overseas. Tapped no, card was frozen, new card on the way. Perfect."
    ] },

  // notifications
  { theme: "notifications", rating: 1, sentiment: "negative",
    titles: ["Notifications stopped working"],
    bodies: [
      "Push notifications stopped working entirely on my {device}. I've checked OS settings, app settings, reinstalled, nothing helps.",
      "I get notifications hours late or in batches. There's no point of a notification that arrives after I already saw the charge."
    ] },
  { theme: "notifications", rating: 3, sentiment: "neutral",
    titles: ["Notification settings are confusing"],
    bodies: [
      "There are too many notification toggles spread across different screens. Hard to figure out which one actually controls what."
    ] },
  { theme: "notifications", rating: 4, sentiment: "positive",
    titles: ["Granular notifications appreciated"],
    bodies: [
      "I love being able to set different alert thresholds for different accounts. Helps me stay on top of spending without being spammed."
    ] },

  // budgeting tools
  { theme: "budgeting tools", rating: 2, sentiment: "negative",
    titles: ["Budget categories are wrong"],
    bodies: [
      "The auto categorization is constantly wrong. My grocery store keeps getting tagged as entertainment. I have to fix every single one.",
      "Budgeting tools feel half baked compared to apps like Monarch. Need rollover budgets and shared categories."
    ] },
  { theme: "budgeting tools", rating: 4, sentiment: "positive",
    titles: ["Budgeting got better"],
    bodies: [
      "The new spending insights are actually useful. I can see exactly where I'm overspending and the visuals are clean."
    ] },

  // credit score
  { theme: "credit score", rating: 3, sentiment: "neutral",
    titles: ["Credit score takes forever to load"],
    bodies: [
      "The credit score widget on the dashboard takes 15+ seconds to render. Just show a cached value and refresh in the background."
    ] },
  { theme: "credit score", rating: 4, sentiment: "positive",
    titles: ["Free credit score is nice"],
    bodies: [
      "Getting my credit score for free in the app saves me from logging into a separate service. Score history charts are a nice touch."
    ] },

  // customer support
  { theme: "customer support", rating: 1, sentiment: "negative",
    titles: ["Support chat goes nowhere", "Cannot reach a human"],
    bodies: [
      "The in-app chat funnels you through 8 menus before you can even talk to a person. Then when you do, the chat disconnects and you start over.",
      "Tried in-app chat three times for a wire transfer issue. Every time the agent hands me off and the conversation drops. Awful."
    ] },
  { theme: "customer support", rating: 2, sentiment: "negative",
    titles: ["Support is hard to find"],
    bodies: [
      "It is genuinely hard to find a phone number in the app. I had to Google it, which feels backwards for a banking app."
    ] },
  { theme: "customer support", rating: 5, sentiment: "positive",
    titles: ["Support agent was great"],
    bodies: [
      "The chat agent solved my dispute in under five minutes. Polite, fast, knew exactly what to do. Best support experience I've had with a bank."
    ] },

  // app performance
  { theme: "app performance", rating: 2, sentiment: "negative",
    titles: ["App is sluggish", "Slow to open"],
    bodies: [
      "The app takes about 8 seconds to open on my {device} which feels like an eternity. The splash screen sits there forever.",
      "Scrolling through transactions is choppy. There's a noticeable stutter every time it loads more rows."
    ] },
  { theme: "app performance", rating: 5, sentiment: "positive",
    titles: ["Fast and snappy"],
    bodies: [
      "Performance on the latest version is great. Cold start is under 2 seconds and everything feels instant once I'm in."
    ] },

  // crashes and bugs
  { theme: "crashes and bugs", rating: 1, sentiment: "negative",
    titles: ["Crashes constantly", "App keeps crashing"],
    bodies: [
      "The app crashes the moment I try to open the deposits tab on my {device}. Reinstalled twice, no change.",
      "Constant crashes on Android {version}. I genuinely cannot use this app anymore until you fix the crash on the transfer screen.",
      "Tapping any chart on the spending screen instantly closes the app. Started after the last update."
    ] },
  { theme: "crashes and bugs", rating: 2, sentiment: "negative",
    titles: ["Bugs everywhere"],
    bodies: [
      "Random UI bugs all over the place. Buttons sometimes don't respond, screens render partially, modals get stuck.",
      "Pull to refresh on the home screen makes the entire dashboard go blank until I force quit."
    ] },

  // biometric login
  { theme: "biometric login", rating: 1, sentiment: "negative",
    titles: ["Face ID broken", "Fingerprint login fails"],
    bodies: [
      "Face ID worked great for a year and now it fails every single time on my {device}. Falls back to password every login.",
      "Fingerprint sign in stopped working completely on Android after the {version} update."
    ] },
  { theme: "biometric login", rating: 5, sentiment: "positive",
    titles: ["Biometrics work great"],
    bodies: [
      "Face ID login is fast and reliable. I can check balances in under three seconds.",
      "Fingerprint login is exactly what I want. No password to remember, secure, and instant."
    ] },

  // mobile check deposit
  { theme: "mobile check deposit", rating: 2, sentiment: "negative",
    titles: ["Check deposit rejects everything"],
    bodies: [
      "The check capture rejects every check I scan. The endorsement is correct, lighting is fine, the camera just refuses to recognize it.",
      "Mobile check deposit camera is much worse than competitor apps. Takes 6+ tries to get one accepted."
    ] },
  { theme: "mobile check deposit", rating: 5, sentiment: "positive",
    titles: ["Best mobile deposit feature"],
    bodies: [
      "Mobile deposit is genuinely the reason I stay with this bank. Easy, fast, and rarely gives me trouble."
    ] },

  // dark mode
  { theme: "dark mode", rating: 1, sentiment: "negative",
    titles: ["Where is dark mode"],
    bodies: [
      "It is 2026 and there's still no dark mode in this app. Every other banking app has had this for years. Please ship it.",
      "Using this at night is painful. The all white interface is exhausting."
    ] },
  { theme: "dark mode", rating: 5, sentiment: "positive",
    titles: ["Finally got dark mode"],
    bodies: [
      "The new dark mode looks beautiful. Excellent contrast, account balances are still easy to read. Thank you for shipping this."
    ] },

  // accessibility
  { theme: "accessibility", rating: 1, sentiment: "negative",
    titles: ["VoiceOver broken"],
    bodies: [
      "VoiceOver does not announce account balances correctly. It reads the dollar sign as the word dollar twice. As a blind user this is frustrating.",
      "Many buttons are unlabeled for screen readers. The transfer button just says button which is useless."
    ] },
  { theme: "accessibility", rating: 4, sentiment: "positive",
    titles: ["Accessibility improvements"],
    bodies: [
      "I appreciate the larger tap targets and better contrast in the new design. Easier to use with my low vision."
    ] },

  // onboarding
  { theme: "onboarding", rating: 2, sentiment: "negative",
    titles: ["Onboarding takes forever"],
    bodies: [
      "Setting up the app for the first time on my {device} took 25 minutes between identity verification, document scans, and waiting on emails.",
      "The new user setup walks you through 14 screens before you can see your account. Too many."
    ] },
  { theme: "onboarding", rating: 5, sentiment: "positive",
    titles: ["Smooth onboarding"],
    bodies: [
      "Signed up and got into the app in under 6 minutes. The ID verification flow with the camera was painless."
    ] },

  // security and trust
  { theme: "security and trust", rating: 2, sentiment: "negative",
    titles: ["Security questions stuck"],
    bodies: [
      "I can never get the security questions to accept my answers. They're case sensitive and there's no warning about that.",
      "The app says I need to verify my identity but the verification screen is blank. I'm completely stuck."
    ] },
  { theme: "security and trust", rating: 5, sentiment: "positive",
    titles: ["Feels secure", "Strong security features"],
    bodies: [
      "Trusted devices, biometric prompts for sensitive actions, instant alerts on logins. I feel like my money is genuinely safe.",
      "Love that I can see a list of trusted devices and revoke any of them from the app."
    ] },
];

// Mid-rating filler templates to balance distribution
const FILLER = [
  { theme: "transaction history", rating: 4, sentiment: "positive",
    titles: ["Good enough"],
    bodies: ["The transaction list is solid. Small things could improve, like better merchant logos, but overall it does the job."] },
  { theme: "notifications", rating: 5, sentiment: "positive",
    titles: ["Real-time alerts"],
    bodies: ["Real-time spending alerts are great. I see purchases the second they post."] },
  { theme: "transfers", rating: 4, sentiment: "positive",
    titles: ["Decent transfer experience"],
    bodies: ["Internal transfers are quick. External takes a couple days but it's predictable."] },
  { theme: "deposits", rating: 4, sentiment: "positive",
    titles: ["Deposits work fine"],
    bodies: ["Direct deposits hit early most pay periods. Mobile check deposit is reliable."] },
  { theme: "bill pay", rating: 5, sentiment: "positive",
    titles: ["Bill pay never misses"],
    bodies: ["I've used scheduled bill pay for years and it has never missed a payment. Set and forget."] },
  { theme: "budgeting tools", rating: 3, sentiment: "neutral",
    titles: ["Budgeting is okay"],
    bodies: ["The budgeting features are fine but not best in class. I still use a separate app for serious budgeting."] },
  { theme: "credit score", rating: 5, sentiment: "positive",
    titles: ["Free FICO is nice"],
    bodies: ["Having my FICO score updated in the app monthly without paying for it is a nice perk."] },
  { theme: "app performance", rating: 4, sentiment: "positive",
    titles: ["Performance is fine"],
    bodies: ["App opens fast and runs smoothly on my {device}. No real complaints."] },
  { theme: "security and trust", rating: 4, sentiment: "positive",
    titles: ["Solid security"],
    bodies: ["Two factor and biometrics work well together. I feel safe using this for serious banking."] },
  { theme: "dark mode", rating: 4, sentiment: "positive",
    titles: ["Dark mode is great"],
    bodies: ["Dark mode is well done. Charts use proper dark colors and the icons aren't blinding."] },
];

const ALL_TEMPLATES = [...TEMPLATES, ...FILLER];

const PRODUCT_INTERPRETATIONS = {
  "login and authentication": "Authentication friction is causing users to lose access at the worst moments. Investigate session timeout config, 2FA delivery latency, and post-update token migration logic.",
  "account balance accuracy": "Stale or inaccurate balances erode trust. Audit the data sync pipeline between core banking and the mobile cache, and reconsider how pending vs available balance is communicated.",
  "transaction history": "Users expect parity with the web experience. Extend mobile transaction history depth and improve search ranking for merchant strings.",
  "deposits": "Deposit failures and delays directly block real-world needs like rent and bills. Review deposit posting SLAs and surface clearer failure reasons.",
  "transfers": "Transfer reliability is foundational. Investigate stuck transfer states and add proactive status updates so users do not need to call.",
  "bill pay": "Bill pay is mostly working but presentation needs work. Improve the scheduled payments calendar layout for small screens.",
  "card controls": "Card lock and travel notices must take effect immediately. Audit the propagation path from mobile UI to the issuer authorization system.",
  "fraud alerts": "Latency between fraudulent activity and the alert is too high. Move alerting closer to the authorization decision and tune the false positive rate.",
  "notifications": "Notification reliability and clarity need attention. Consolidate the notification settings UI and verify push delivery on both platforms.",
  "budgeting tools": "Budgeting categorization quality is the biggest blocker. Improve merchant classification and add user-friendly correction flows.",
  "credit score": "Credit score loading times damage the dashboard experience. Cache aggressively and refresh in the background.",
  "customer support": "Support hand-offs are dropping conversations and frustrating users. Audit the chat continuity logic and make phone support discoverable.",
  "app performance": "Performance regressions appeared in recent versions. Profile cold start and transaction list scrolling on mid-tier devices.",
  "crashes and bugs": "Crash rates spiked after a recent release. Triage top crash signatures (deposits tab, transfer screen, charts) and ship a hotfix.",
  "biometric login": "Biometric breakage post-update is a recurring pattern. Add regression tests for biometric flows on iOS Face ID and Android fingerprint.",
  "mobile check deposit": "Check capture acceptance rate appears low. Tune the image processing pipeline and provide better real-time feedback during capture.",
  "dark mode": "Dark mode is the single most requested feature. Ship a polished dark theme with proper contrast across all screens.",
  "accessibility": "Screen reader and contrast issues exclude users with disabilities. Conduct an end-to-end accessibility audit with VoiceOver and TalkBack.",
  "onboarding": "Onboarding length is causing drop-off. Streamline identity verification and reduce the number of mandatory pre-account screens.",
  "security and trust": "Security flows must be both strong and forgiving. Improve error messaging on identity verification and security questions."
};

const BUSINESS_IMPACTS = {
  1: "High risk of churn and public complaints. May escalate to executive support and social media.",
  2: "Material satisfaction hit. Likely to lower NPS and increase support volume.",
  3: "Neutral impact, but unaddressed feedback can erode satisfaction over time.",
  4: "Modest positive signal. Confirms the feature direction is working for this segment.",
  5: "Strong positive signal. Worth amplifying in marketing and protecting in future releases."
};

const NEXT_ACTIONS = {
  "login and authentication": "Audit session timeout settings and prioritize a hotfix for the post-update login regression.",
  "account balance accuracy": "Tighten the balance refresh SLA and clarify pending vs available balance copy.",
  "transaction history": "Expand mobile transaction depth to match web and improve in-app transaction search.",
  "deposits": "Reduce deposit failure rate and add specific failure messaging.",
  "transfers": "Add proactive status updates for in-flight transfers.",
  "bill pay": "Redesign the bill pay calendar for mobile.",
  "card controls": "Add server-side confirmation of card lock and travel notice activation.",
  "fraud alerts": "Move fraud alerts inline with authorization and tune detection thresholds.",
  "notifications": "Consolidate notification settings and validate push delivery end-to-end.",
  "budgeting tools": "Improve merchant categorization and add a one-tap correction.",
  "credit score": "Cache the credit score widget and refresh asynchronously.",
  "customer support": "Audit chat continuity and surface phone support clearly.",
  "app performance": "Profile cold start and infinite scroll performance on mid-tier devices.",
  "crashes and bugs": "Ship a hotfix targeting the top crash signatures from the last release.",
  "biometric login": "Add automated regression coverage for Face ID and fingerprint flows.",
  "mobile check deposit": "Tune check image acceptance and improve in-capture feedback.",
  "dark mode": "Polish dark mode contrast across all screens.",
  "accessibility": "Conduct a full screen reader and contrast audit.",
  "onboarding": "Streamline identity verification and trim non-critical onboarding screens.",
  "security and trust": "Improve security question UX and identity verification error states."
};

// Deterministic PRNG so the dataset is stable across regenerations
function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(1729);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const pickWeighted = (entries) => {
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [val, w] of entries) {
    r -= w;
    if (r <= 0) return val;
  }
  return entries[entries.length - 1][0];
};
const randomDateInLast = (months) => {
  const now = new Date("2026-05-04T12:00:00Z").getTime();
  const sixMonthsMs = months * 30 * 24 * 60 * 60 * 1000;
  const ts = now - rand() * sixMonthsMs;
  return new Date(ts).toISOString();
};

function priorityFor(rating, customerValue, sentiment) {
  if (rating === 1 && customerValue >= 7) return "critical";
  if (rating === 1) return "high";
  if (rating === 2 && customerValue >= 6) return "high";
  if (rating === 2) return "medium";
  if (rating === 3) return "medium";
  return sentiment === "positive" ? "low" : "medium";
}

function statusFor(idx, rating) {
  // Distribute statuses with a realistic backlog skew
  const buckets = [
    ["new", 36],
    ["reviewed", 28],
    ["planned", 18],
    ["in_progress", 9],
    ["shipped", 6],
    ["declined", 3],
  ];
  if (rating === 1 && idx % 7 === 0) return "in_progress";
  if (rating === 5 && idx % 5 === 0) return "shipped";
  return pickWeighted(buckets);
}

function fillTemplate(text, ctx) {
  return text
    .replace(/\{device\}/g, ctx.device)
    .replace(/\{version\}/g, ctx.version)
    .replace(/\{platform\}/g, ctx.platform);
}

function fullName() {
  return `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
}

// Determine sentiment from rating with some noise
function sentimentFromRating(rating, hint) {
  if (hint) return hint;
  if (rating <= 2) return rand() < 0.85 ? "negative" : "mixed";
  if (rating === 3) return rand() < 0.5 ? "neutral" : (rand() < 0.5 ? "mixed" : "negative");
  if (rating === 4) return rand() < 0.85 ? "positive" : "neutral";
  return rand() < 0.92 ? "positive" : "mixed";
}

// Target rating distribution. ~25% one-star is unrealistic; we want a real
// banking app shape: many 5s, fewer 4/3, and a meaningful complaint tail.
const RATING_WEIGHTS = [
  [1, 22],
  [2, 14],
  [3, 12],
  [4, 22],
  [5, 38],
];

function buildReview(idx) {
  const rating = pickWeighted(RATING_WEIGHTS);
  const candidates = ALL_TEMPLATES.filter((t) => t.rating === rating);
  const tpl = candidates.length ? pick(candidates) : pick(ALL_TEMPLATES);
  const platform = rand() < 0.52 ? "iOS" : "Android";
  const device = pick(platform === "iOS" ? IOS_DEVICES : ANDROID_DEVICES);
  const version = pickWeighted([
    ["4.8.1", 8],
    ["4.8.2", 12],
    ["4.9.0", 22],
    ["4.9.1", 28],
    ["5.0.0", 30],
  ]);
  const ctx = { device, version, platform };
  const segment = pick(SEGMENTS);
  const customerValue = Math.max(1, Math.min(10, Math.round(
    (segment === "Wealth" ? 8 : segment === "Mortgage" ? 7 : segment === "Small Business" ? 7 : segment === "Credit Card" ? 6 : segment === "Everyday Banking" ? 5 : 3)
    + (rand() * 4 - 2)
  )));
  const sentiment = sentimentFromRating(rating, tpl.sentiment);
  const status = statusFor(idx, rating);
  const priority = priorityFor(rating, customerValue, sentiment);
  const reviewDate = randomDateInLast(6);
  const title = fillTemplate(pick(tpl.titles), ctx);
  const body = fillTemplate(pick(tpl.bodies), ctx);

  return {
    id: `rev_${String(idx + 1).padStart(4, "0")}`,
    reviewer_name: fullName(),
    platform,
    device,
    app_version: version,
    rating,
    review_date: reviewDate,
    sentiment,
    theme: tpl.theme,
    status,
    priority,
    customer_segment: segment,
    customer_value: customerValue,
    title,
    body,
    suggested_interpretation: PRODUCT_INTERPRETATIONS[tpl.theme],
    business_impact: BUSINESS_IMPACTS[rating],
    suggested_next_action: NEXT_ACTIONS[tpl.theme],
  };
}

function ensureCoverage(reviews) {
  // Verify minimum coverage requirements
  const counts = {
    iOS: reviews.filter((r) => r.platform === "iOS").length,
    Android: reviews.filter((r) => r.platform === "Android").length,
    one: reviews.filter((r) => r.rating === 1).length,
    five: reviews.filter((r) => r.rating === 5).length,
  };
  const themeCount = (t) => reviews.filter((r) => r.theme === t).length;
  return {
    total: reviews.length,
    iOS: counts.iOS,
    Android: counts.Android,
    "1-star": counts.one,
    "5-star": counts.five,
    "login and authentication": themeCount("login and authentication"),
    "crashes and bugs": themeCount("crashes and bugs"),
    "deposits": themeCount("deposits"),
    "transfers": themeCount("transfers"),
    "notifications": themeCount("notifications"),
    "customer support": themeCount("customer support"),
    "biometric login": themeCount("biometric login"),
    "app performance": themeCount("app performance"),
    "fraud alerts": themeCount("fraud alerts"),
  };
}

function generate() {
  const reviews = [];
  // Pre-seed required theme coverage so we always meet the minimums
  const required = [
    ["login and authentication", 11],
    ["crashes and bugs", 11],
    ["deposits", 11],
    ["transfers", 11],
    ["notifications", 11],
    ["customer support", 11],
    ["biometric login", 9],
    ["app performance", 9],
    ["fraud alerts", 9],
  ];

  let idx = 0;
  for (const [theme, count] of required) {
    for (let i = 0; i < count; i++) {
      const candidates = ALL_TEMPLATES.filter((t) => t.theme === theme);
      const tpl = pick(candidates);
      const r = buildReview(idx);
      // Force this review to use the targeted theme template
      const platform = rand() < 0.5 ? "iOS" : "Android";
      const device = pick(platform === "iOS" ? IOS_DEVICES : ANDROID_DEVICES);
      const version = pickWeighted([
        ["4.8.1", 8], ["4.8.2", 12], ["4.9.0", 22], ["4.9.1", 28], ["5.0.0", 30],
      ]);
      const ctx = { device, version, platform };
      const sentiment = sentimentFromRating(tpl.rating, tpl.sentiment);
      const segment = pick(SEGMENTS);
      const customerValue = Math.max(1, Math.min(10, Math.round(
        (segment === "Wealth" ? 8 : segment === "Mortgage" ? 7 : segment === "Small Business" ? 7 : segment === "Credit Card" ? 6 : segment === "Everyday Banking" ? 5 : 3)
        + (rand() * 4 - 2)
      )));
      reviews.push({
        ...r,
        platform,
        device,
        app_version: version,
        rating: tpl.rating,
        sentiment,
        theme,
        priority: priorityFor(tpl.rating, customerValue, sentiment),
        customer_segment: segment,
        customer_value: customerValue,
        title: fillTemplate(pick(tpl.titles), ctx),
        body: fillTemplate(pick(tpl.bodies), ctx),
        suggested_interpretation: PRODUCT_INTERPRETATIONS[theme],
        suggested_next_action: NEXT_ACTIONS[theme],
      });
      idx++;
    }
  }

  // Fill the rest randomly until we hit ~165 with a healthy mix
  const targetTotal = 168;
  while (reviews.length < targetTotal) {
    reviews.push(buildReview(idx));
    idx++;
  }

  // Re-id sequentially after generation
  reviews.forEach((r, i) => {
    r.id = `rev_${String(i + 1).padStart(4, "0")}`;
  });

  // Sort by review_date descending (newest first) for stable inspection
  reviews.sort((a, b) => new Date(b.review_date) - new Date(a.review_date));
  reviews.forEach((r, i) => {
    r.id = `rev_${String(i + 1).padStart(4, "0")}`;
  });

  return reviews;
}

const reviews = generate();
const coverage = ensureCoverage(reviews);

mkdirSync(dirname(OUT_PATH), { recursive: true });
writeFileSync(
  OUT_PATH,
  JSON.stringify(
    {
      generated_at: new Date().toISOString(),
      schema_version: 1,
      coverage,
      reviews,
    },
    null,
    2
  )
);

console.log(`Wrote ${reviews.length} reviews to ${OUT_PATH}`);
console.log("Coverage:", coverage);
