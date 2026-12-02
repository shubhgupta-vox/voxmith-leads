// Every Evals for Evals sentence in one place. Plain words: no "AI", "conversations" not "calls", no stats jargon outside HOW.
import type { Card, Judge, Twin } from "../lib/judgeApi";

export const BOOK_URL = "https://calendly.com/manvendra-singh-voxmith/30min";
export const APP_URL = "https://app.voxmith.com";

export const HERO = {
  kicker: "Evals for Evals · free",
  lead: "Your judges grade your conversations.",
  title: "Who checks the judges?",
  sub: "Paste the prompts that grade your conversations. We write about 40 test conversations with known answers, run your judges on them 3 times, and show exactly what they miss.",
  cta: "Test my judges",
  example: "See an example",
  exampleReal: "See a real report",
  trust: ["Free, about 5 minutes", "Deleted after 7 days", "Examples need no email"],
  visual: "From a real example report",
};
export const GET = {
  title: "What you get",
  items: [
    { title: "Which judge is weakest", body: "Every judge runs 3 times on the same conversations. The one to fix first is on top." },
    { title: "The exact misses", body: "The conversation, the answer it should get, and what your judge said and why." },
    { title: "A fix you can paste", body: "A suggested prompt edit, with one free re-test on the same conversations: before and after." },
  ],
};
export const EXAMPLES = {
  title: "Real reports on made-up conversations",
  sub: "Each one is a real run of real judge prompts. Open any of them, no email needed.",
  judges: (n: number) => `${n} ${n === 1 ? "judge" : "judges"}`,
  open: "Open report",
};
export const FORM = {
  title: "Test your own judges",
  sub: "Paste your prompts, check what we found, pick your model, confirm your email. The test keeps running if you close the tab.",
};
export const PAUSED = "Testing your own judges isn't open right now. The example reports below are real runs you can explore.";

export const STEPS = ["Paste", "Check", "Model", "Confirm email", "Results"];

export const PASTE = {
  label: "Paste one judge prompt, or all of them.",
  more: "Add another judge",
  agent: "What does your agent do? (optional)",
  agentHint: "One line, for example “Answers questions about orders for an online shop.”",
  kind: "Conversation type",
  chat: "Chat agent",
  voice: "Voice agent",
  voiceHint: "Voice adds speech-to-text noise and interruptions to the test conversations.",
  sample: "Paste a sample",
  placeholder: "You are reviewing a support conversation. FAIL if the agent promises a refund without checking the order…",
  moreOptions: "More options",
  busy: "Reading your prompts… (about 30 seconds)",
  retention: (days: number) => `Your prompts and results are deleted after ${days} days. To run the test we send them to models on Amazon Bedrock.`,
  submit: "Find my judges",
  empty: "Paste at least one judge prompt.",
  tooLong: (max: number) => `This box is over ${max.toLocaleString("en")} characters. Split it into two boxes.`,
};

export const SAMPLE_JUDGE = `You are reviewing a customer support chat. Check whether the agent followed our refund policy: refunds are allowed within 30 days of purchase for unused items, and the agent must check the order before promising one.

Answer PASS if the policy was followed, FAIL if the agent promised or refused a refund against the policy, or N/A if no refund came up. Give a one-line reason.

{{transcript}}`;

export const CHECK = {
  found: (names: string[]) => `We found ${names.length} ${names.length === 1 ? "judge" : "judges"}: ${names.join(", ")}.`,
  pick: (max: number) => `Pick the ${max} to test.`,
  none: "We couldn't find a judge in this. A judge prompt tells a model how to grade a conversation, like ‘Fail if the agent promises a refund without checking the order.’",
  keys: "We hid something that looked like a key before sending anything.",
  rename: (name: string) => `Name of the ${name} judge`,
  passFail: "Pass or fail",
  change: "Change",
  pickSome: "Pick at least one judge to test.",
};
export function scoreLine(j: Judge, threshold: number) {
  const lower = j.higher_is_better === false;
  return `Score ${j.scale_min ?? 1}–${j.scale_max ?? 5} · passes at ${threshold}${lower ? " or less" : "+"}`;
}

export const MODEL = {
  slow: "Slower: about 10–25 minutes, we'll email you",
  title: "Which model runs your judges today?",
  other: "Other models",
  notHere: "My model isn't here",
  askedLabel: "Tell us yours",
  closest: (label: string) => `Not offered yet. Closest we have: ${label}.`,
  notYet: (label: string) => `Not available yet — closest: ${label}`,
  noClosest: "Not offered yet. Pick the closest one above and we'll note what you use.",
  more: "More options",
  second: "Compare with a second model",
  none: "No second model",
  temp: "Temperature",
  tempHint: "0 is the usual setting for judges. Use 0.7 if yours runs warmer.",
  start: "Start test",
  pick: "Pick a model.",
};

export const EMAIL = {
  title: "Where should we send your report?",
  label: "Work email",
  note: "We email a 6-digit code and your report link. No newsletter. One free test per day.",
  send: "Send code",
  invalid: "Enter a valid email.",
  codeNote: "Your test starts as soon as you confirm.",
  confirm: "Confirm and start",
  change: "Change something first",
};

export const RUN = {
  title: "Testing your judges",
  again: "Start again",
  gridSoon: "Each test conversation shows up here as a square once your judges have answered it.",
  tally: (done: number, total: number) => `${done} of ${total} checks done`,
  steps: ["Writing 40 test conversations…", "Double-checking the answers…", "Running your judges 3 times…", "Writing fixes…"],
  wait: (minutes: number | null) => `${minutes ? `About ${minutes} more minute${minutes === 1 ? "" : "s"}` : "A few minutes"}. We'll also email you the link. You can close this tab.`,
  queue: (pos: number, min: number) => `You're #${pos} in line, about ${min} min. You can close this tab.`,
  slow: "Taking longer than usual. Keep this tab or use the link we emailed.",
  waitlisted: "We're full for today. We'll email you when it opens.",
  start: "Start my test now",
  sample: (judge: string) => `Here's one we wrote for your ${judge} judge`,
  failed: "Something went wrong on our side and this test didn't finish. Sorry. It doesn't count as your free test for today, so you can start again.",
  draft: "This test hasn't started yet: the email wasn't confirmed.",
  gone: "This test isn't available any more. Results are deleted after 7 days, or when you delete them.",
};

export const GRID = {
  title: "Every test conversation",
  legend: "• waiting · ✓ right · ✗ wrong · ~ gave different answers · ○ no usable answer · – not scored",
  tapHint: "Tap a ✗ to see that miss.",
};

export const REPORT = {
  title: "Your judge report",
  labelNote: "Our test conversations can be wrong too (about 1 in 10, even when both our models agree). Mark any that look wrong and the scores update.",
  stopped: (why: string) =>
    why === "budget" ? "This test reached its spending limit; these results cover what finished."
    : why === "interrupted" ? "This test was interrupted on our side; these results cover what finished."
    : "We stopped at the time limit; these results cover what finished.",
  catches: "Catches problems",
  catchesAsk: "When a conversation breaks your rule, does your judge say FAIL?",
  falseAlarms: "False alarms",
  falseAlarmsAsk: "When nothing broke your rule, does your judge still say FAIL?",
  consistency: "Consistency",
  flipsShort: "Changes its answer",
  flipsAsk: "We asked 3 times about the same conversation. Did the answer change?",
  noVerdict: "No usable answer",
  twins: "Small change test",
  twinsAsk: "We changed one reply in a conversation. Does your judge notice?",
  misses: (n: number) => `Misses (${n})`,
  disputed: (n: number) => `Left out of the scores (${n}): we couldn't agree on the right answer`,
  disputedNote: "The model that wrote these conversations and the model that checked them gave different answers. Your rule may be unclear for cases like these.",
  disputedRow: (w: string, c: string, j: string) => `writer said ${w}, checker said ${c}, your judge said ${j}.`,
  shouldBe: "Right answer",
  naHint: "N/A means your rule never comes up in this conversation (nothing to pass or fail). Saying FAIL here counts as a false alarm.",
  missedGroup: "Missed problems: the conversation broke your rule, your judge didn't say FAIL",
  faGroup: "False alarms: nothing broke your rule, your judge said FAIL",
  showMore: (n: number) => `Show ${n} more`,
  showFewer: "Show fewer",
  verdictWarn: "Good to know",
  judgeSaid: "Your judge",
  showConv: "Show the conversation",
  wrongLabel: "This label looks wrong to me",
  unWrongLabel: "Marked as wrong · undo",
  marked: (n: number) => `You marked ${n} ${n === 1 ? "label" : "labels"} as wrong (left out of the scores)`,
  exampleLabel: "In your own test, scores update when you do this.",
  download: "Download the test set",
  downloadNote: "The conversations we wrote, with the right answer for each judge. Keep using them.",
  how: "How we measured",
  del: "Delete my data now",
  delConfirm: "Delete your prompts, test conversations and results now? This can't be undone.",
  delYes: "Yes, delete everything",
  delNo: "Keep it",
  deleted: "Deleted. Nothing you pasted or got back is kept. (It still counts as today's free test.)",
  cta: "VoxMith runs checked judges on every live conversation.",
  book: "Book a demo",
  try: "Try VoxMith",
};

const of = (x: number, n: number) => `${x} of ${n}`;
export const cardLines = {
  catches: (c: Card) => c.catch.n ? `Said FAIL on ${of(c.catch.x, c.catch.n)} conversations that broke the rule.` : "None of our conversations broke this rule.",
  catchReason: (c: Card) => c.catch_reason && c.catch_reason.n ? `We checked its reason on ${c.catch_reason.n} of these: it named the real problem in ${c.catch_reason.x}.` : null,
  majority: (c: Card) => c.catch_majority.n && c.catch_majority.x !== c.catch_majority.run1
    ? `If you asked 3 times and went with the majority, it would catch ${of(c.catch_majority.x, c.catch_majority.n)}.` : null,
  // false_alarms = fa_pass + fa_na, so the split replaces the total rather than adding to it.
  falseAlarms: (c: Card) => !c.false_alarms.n ? "None of our conversations followed this rule."
    : c.fa_na.n > 0 ? `Said FAIL on ${of(c.fa_pass.x, c.fa_pass.n)} that followed the rule, and ${of(c.fa_na.x, c.fa_na.n)} where the rule never came up.`
    : `Said FAIL on ${of(c.false_alarms.x, c.false_alarms.n)} conversations that followed the rule.`,
  flips: (c: Card) => !c.flips.n ? "Not measured."
    : c.flips.x ? `Changed its answer on ${of(c.flips.x, c.flips.n)} conversations.`
    : `Gave the same answer all 3 times on all ${c.flips.n} conversations.`,
  errors: (c: Card) => (c.errors ? `${c.errors} ${c.errors === 1 ? "answer" : "answers"} failed on our side (or ran past our 600-token answer limit) and weren't counted.` : null),
  noVerdict: (c: Card) => (c.no_verdict.x ? `${c.no_verdict.x} ${c.no_verdict.x === 1 ? "time" : "times"}` : null),
  range: (lo: number, hi: number, n: number) => lo === hi ? null : `Small test, so the real number could be anywhere from ${lo} to ${hi} of ${n}.`,
  few: (n: number) => `Only ${n} ${n === 1 ? "conversation" : "conversations"}: too few to be sure.`,
};
export function twinLines(t: { must_fail: Twin; must_pass: Twin }) {
  const f = t.must_fail, p = t.must_pass;
  const out = [f.informative
    ? `We broke one reply in a good conversation. Caught ${of(f.right, f.informative)}.`
    : "We broke one reply in a good conversation, but none of these could be used."];
  if (f.built < f.planned) out.push(`We could only build ${f.built} of the ${f.planned} we wanted.`);
  if (p.built > 0) out.push(`We reworded one reply without breaking the rule. It still said PASS on ${of(p.right, p.informative)}.`);
  return out;
}

export const FIX = {
  title: "Suggested fix",
  edit: "Your prompt with the fix (edit it if you like)",
  editOpen: "Edit before re-testing",
  copy: "Copy fixed prompt",
  copied: "Copied",
  retest: (left: number) => `Re-test with this fix (${left} free today)`,
  used: "You've used today's free re-test.",
  busy: "Re-testing on the same conversations…",
  failed: "The re-test didn't finish. Please try again later.",
  before: "Before",
  after: "After",
  example: "Re-testing works in your own test.",
};

export const SHARE = {
  title: "Share your scores",
  note: "The link shows only judge names and scores. Never your prompts or conversations. Rename the judges if you like. The link works for 7 days.",
  create: "Create share link",
  copy: "Copy link",
  copied: "Copied",
  remove: "Remove share link",
  publicTitle: "Judge check results",
  publicSub: (model: string) => `Judges tested with ${model} on conversations with known answers.`,
  footer: "analyze.voxmith.com/judge",
  example: "See a full example report",
  own: "Test your own judges",
};
export const shareLines = (c: { catch: { x: number; n: number }; false_alarms: { x: number; n: number }; flips: { x: number; n: number } }) => [
  `Caught ${of(c.catch.x, c.catch.n)}`, `False alarms ${of(c.false_alarms.x, c.false_alarms.n)}`, `Changed its answer ${of(c.flips.x, c.flips.n)}`,
];

export const EXAMPLE = {
  title: "Example report",
  others: "More examples",
  own: "Test your own judges",
  note: "A real run on made-up conversations. No email needed.",
  pick: "Other examples",
  missing: "We couldn't load this example.",
};

export function howWeMeasured(v: { generator: string; checker: string; models: { label: string }[] }) {
  return [
    `${v.generator} wrote the test conversations, each aimed at one of your judges, with the answer it should get and why. ${v.checker} read every conversation separately and gave its own answer. When the two disagreed, or the case was borderline, we left it out of the scores and listed it under "Left out of the scores".`,
    `Your judges ran on ${v.models.map((m) => m.label).join(" and ")} at the temperature you picked: 3 times, a few minutes apart, on the conversations aimed at each judge, and once on all the others (that is where most false alarms show up). "Caught" and "false alarms" count the first run only. "Changes its answer" counts conversations where the 3 runs did not all agree; it becomes a problem only when it happens on at least 2 clear cases and more than a few percent of them.`,
    "\"Likely between\" is a 95% Wilson score interval, shown as counts. When there are too few test cases for a useful range, we say “too few to tell” instead.",
    "The small change test makes a copy of a good conversation with one reply broken. A judge that passes both copies is not reading closely.",
    "Even when both models agree, about 1 test label in 10 can still be wrong (we checked by hand on two packs). That is why every miss has a \"This label looks wrong\" button: the conversation then leaves all the scores. Nothing is re-run.",
    "When two models are compared, each conversation can count once per judge, so the comparison is a little more confident than it should be. Read \"did better on these tests\" as a strong hint, not proof.",
  ];
}
