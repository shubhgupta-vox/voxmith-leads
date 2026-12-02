/// <reference types="node" />
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cardLines, twinLines } from "../data/judgeCopy";
import type { Card, Model, RunView } from "./judgeApi";
import { barParts, cellFor, closestModel, countRange, etaMinutes, firstUserLine, gridProgress, missGroups, modelGroup, needsPoll, rowCodes, sortCards, splitVerdict, stageStep, testSetCsv, testSetJson, verdictWord } from "./judgeLogic";

const sample = JSON.parse(readFileSync(new URL("../../public/judge/examples/support.json", import.meta.url), "utf8")) as RunView;
const cards = sample.report!.per_model[sample.report!.models[0]].judges;

describe("countRange", () => {
  it("turns 0-1 bounds into counts", () => expect(countRange({ lo: 0.359, hi: 0.918, n: 7 })).toEqual({ lo: 3, hi: 6 }));
  it("handles n=0", () => expect(countRange({ lo: 0, hi: 1, n: 0 })).toEqual({ lo: 0, hi: 0 }));
});

describe("grid cells", () => {
  it("maps codes to glyphs with words", () => {
    expect(cellFor("w", true)).toMatchObject({ glyph: "✗", label: "wrong" });
    expect(cellFor("f", true)?.glyph).toBe("~");
  });
  it("missing = waiting while running, nothing after", () => {
    expect(cellFor(undefined, false)?.label).toBe("waiting");
    expect(cellFor(undefined, true)).toBeNull();
  });
});

describe("cards", () => {
  it("orders weakest first, stable within a status", () => {
    const mk = (id: string, status: Card["status"]) => ({ id, status }) as Card;
    expect(sortCards([mk("a", "Solid"), mk("b", "Fix first"), mk("c", "Too few to tell"), mk("d", "Fix first")]).map((c) => c.id)).toEqual(["b", "d", "c", "a"]);
  });
  it("words a card without double counting false alarms", () => {
    const r = (x: number, n: number) => ({ x, n, lo: 0, hi: 1, enough: true });
    const twin = (planned: number, built: number, informative: number, right: number) => ({ planned, built, informative, right, base_failed: 0 });
    const j = {
      id: "j", name: "T", status: "Fix first", catch: r(7, 7), catch_reason: { x: 6, n: 6 }, catch_majority: { x: 4, run1: 5, n: 5 },
      false_alarms: r(10, 15), fa_pass: { x: 0, n: 2 }, fa_na: { x: 10, n: 13 }, flips: { x: 1, n: 9, borderline: 0, clear: 1 }, no_verdict: { x: 0, n: 42 },
      twins: { must_fail: twin(6, 3, 3, 2), must_pass: twin(0, 0, 0, 0) }, disputed: [], misses: [],
    } as Card;
    expect(cardLines.falseAlarms(j)).toBe("Said FAIL on 0 of 2 that followed the rule, and 10 of 13 where the rule never came up.");
    expect(cardLines.flips(j)).toBe("Changed its answer on 1 of 9 conversations.");
    expect(cardLines.majority(j)).toBe("If you asked 3 times and went with the majority, it would catch 4 of 5.");
    const ok = { ...j, fa_na: { x: 0, n: 0 }, false_alarms: r(2, 14), fa_pass: { x: 2, n: 14 }, flips: { x: 0, n: 12, borderline: 0, clear: 0 }, catch_majority: { x: 5, run1: 5, n: 5 } };
    expect(cardLines.flips(ok)).toBe("Gave the same answer all 3 times on all 12 conversations.");
    expect(cardLines.falseAlarms(ok)).toBe("Said FAIL on 2 of 14 conversations that followed the rule.");
    expect(cardLines.majority(ok)).toBeNull();
    expect(cardLines.noVerdict(ok)).toBeNull();
    expect(cardLines.errors(ok)).toBeNull();
    expect(cardLines.errors({ ...ok, errors: 3 })).toBe("3 answers failed on our side (or ran past our 600-token answer limit) and weren't counted.");
    expect(twinLines(ok.twins)).toEqual(["We broke one reply in a good conversation. Caught 2 of 3.", "We could only build 3 of the 6 we wanted."]);
  });
  it("never says stable or uses %", () => {
    for (const c of cards) for (const f of Object.values(cardLines)) {
      const s = typeof f === "function" && f.length === 1 ? (f as (c: Card) => string | null)(c) : null;
      if (s) expect(s).not.toMatch(/stable|%/i);
    }
  });
  it("words verdicts", () => { expect(verdictWord("na")).toBe("N/A"); expect(verdictWord("fail")).toBe("FAIL"); });
});

describe("run state", () => {
  it("polls while queued/running or a re-test runs", () => {
    expect(needsPoll({ ...sample, status: "running" })).toBe(true);
    expect(needsPoll(sample)).toBe(false);
    expect(needsPoll({ ...sample, fix_run: { judge: "j1", status: "queued" } })).toBe(true);
  });
  it("maps stages to steps", () => { expect(stageStep("writing")).toBe(0); expect(stageStep("fixes")).toBe(3); expect(stageStep("done")).toBe(4); expect(stageStep(null)).toBe(0); });
  it("never shows 0 minutes", () => { expect(etaMinutes(10)).toBe(1); expect(etaMinutes(185)).toBe(3); expect(etaMinutes(null)).toBe(1); });
});

describe("closestModel", () => {
  const models = [
    ["claude-haiku-4.5", "anthropic"], ["claude-sonnet-4.6", "anthropic"], ["gpt-oss-120b", "openai"], ["gpt-oss-20b", "openai"],
    ["deepseek-v3.2", "deepseek"], ["qwen3-235b", "qwen"], ["kimi-k2.5", "moonshot"], ["nova-pro", "amazon"],
  ].map(([id, family]) => ({ id, label: id, provider: "bedrock", family, popular: true }) as Model);
  const notYet = [{ id: "gpt-4o-mini", label: "GPT-4o mini", closest: "gpt-oss-120b" }, { id: "gpt-5.4", label: "GPT-5.4", closest: "gpt-oss-120b" }];
  const c = (s: string, ms = models) => closestModel(s, ms, notYet)?.id ?? null;
  it("maps common names to offered models only", () => {
    expect(c("Claude 3.5 Sonnet")).toBe("claude-sonnet-4.6");
    expect(c("claude haiku")).toBe("claude-haiku-4.5");
    expect(c("GPT-4o mini")).toBe("gpt-oss-120b");  // a not-yet model: the server's pick
    expect(c("gpt-5.9")).toBe("gpt-oss-120b");
    expect(c("gpt-4.1 nano")).toBe("gpt-oss-20b");
    expect(c("Gemini 2.5 Pro")).toBe("qwen3-235b");
    expect(c("Llama 3.1 70B")).toBe("qwen3-235b");
    expect(c("DeepSeek R1")).toBe("deepseek-v3.2");
    expect(c("kimi")).toBe("kimi-k2.5");
    expect(c("my own fine-tune")).toBeNull();
    expect(c("  ")).toBeNull();
  });
  it("never returns an id that isn't offered", () => {
    const ids = new Set(models.map((m) => m.id));
    for (const s of ["claude", "opus", "haiku", "gemini", "llama", "mistral", "deepseek", "gpt-6", "o3", "nova"]) { const r = c(s); expect(r === null || ids.has(r)).toBe(true); }
    expect(c("mistral", models.filter((m) => m.id !== "qwen3-235b"))).toBe("gpt-oss-120b");
    expect(c("mistral", models.filter((m) => !["qwen3-235b", "gpt-oss-120b"].includes(m.id)))).toBeNull();
  });
  it("groups by family, not provider", () => {
    expect(modelGroup(models[2])).toBe("OpenAI");
    expect(modelGroup(models[4])).toBe("DeepSeek");
    expect(modelGroup({ id: "kimi-k2", label: "", provider: "bedrock", popular: false })).toBe("Kimi");
  });
});

describe("test set download", () => {
  it("CSV has one row per conversation x labelled judge, quoted safely", () => {
    const csv = testSetCsv(sample);
    const lines = csv.trim().split("\r\n");
    expect(lines[0]).toBe("conversation,judge,expected,why,checker,transcript");
    const labelled = sample.convs!.reduce((n, c) => n + Object.keys(c.labels).length, 0);
    // transcripts contain newlines inside quotes, so count rows by the leading conversation id instead
    expect(csv.match(/\r\n[ct]\d+,/g)?.length).toBe(labelled);
    expect(testSetCsv({ judges: [{ id: "j", name: "A, B" } as never], convs: [{ id: "c1", labels: { j: { expected: "fail", why: 'said "no"', turn: 1 } }, checker: {}, turns: [{ role: "user", text: "hi" }] } as never] }))
      .toBe('conversation,judge,expected,why,checker,transcript\r\nc1,"A, B",fail,"said ""no""",,User: hi\r\n');
  });
  it("JSON keeps judges, conversations and labels", () => {
    const j = JSON.parse(testSetJson(sample));
    expect(j.judges).toHaveLength(3);
    expect(j.conversations).toHaveLength(sample.convs!.length);
    expect(j.conversations[0].labels.j1.expected).toBeTruthy();
  });
});

describe("redesign helpers", () => {
  it("rowCodes keeps order and drops missing cells when done", () => {
    const g = { convs: ["a", "b", "c"], aimed: {}, cells: { j: { a: "r", c: "w" } } } as unknown as import("./judgeApi").Grid;
    expect(rowCodes(g, "j", true)).toEqual(["r", "w"]);
    expect(rowCodes(g, "j", false)).toEqual(["r", undefined, "w"]);
    expect(rowCodes(g, "x", false)).toEqual([undefined, undefined, undefined]);
  });
  it("gridProgress counts filled cells", () => {
    expect(gridProgress(sample.grid!, sample.judges.length).total).toBe(sample.grid!.convs.length * sample.judges.length);
    expect(gridProgress({ convs: ["a", "b"], aimed: {}, cells: { j: { a: "r" } } }, 2)).toEqual({ done: 1, total: 4 });
  });
  it("barParts uses real x/n and shows a range only when there are enough cases", () => {
    expect(barParts({ x: 3, n: 5, lo: 0.23, hi: 0.88, enough: true })).toEqual({ value: 60, range: { lo: 23, hi: 88 } });
    expect(barParts({ x: 3, n: 5, lo: 0.23, hi: 0.88, enough: false }).range).toBeNull();
    expect(barParts({ x: 0, n: 0 })).toEqual({ value: 0, range: null });
    expect(barParts({ x: 2, n: 1 }).value).toBe(100);
  });
  it("splitVerdict takes the first sentence", () => {
    expect(splitVerdict("Fix A first: it failed 3 of 4. B is fine.")).toEqual({ lead: "Fix A first: it failed 3 of 4.", rest: "B is fine." });
    expect(splitVerdict("One line only")).toEqual({ lead: "One line only", rest: "" });
  });
  it("missGroups splits by kind", () => {
    const g = missGroups(cards.flatMap((c) => c.misses));
    expect(g.missed.length + g.falseAlarms.length).toBe(cards.flatMap((c) => c.misses).length);
    expect(g.missed.every((m) => m.kind === "missed")).toBe(true);
  });
  it("firstUserLine finds the user turn", () => {
    expect(firstUserLine([{ role: "context", text: "ctx" }, { role: "user", text: "hi" }])).toBe("hi");
    expect(firstUserLine([])).toBe("");
  });
});
