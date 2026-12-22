import test from "node:test";
import assert from "node:assert/strict";
import { CHANCES, score, keyMarks, status, pickAnswer, emptyStats, addResult } from "../public/game.js";
import { WORDS } from "../public/words.js";

const short = (g, a) => score(g, a).map((m) => ({ hit: "G", near: "Y", miss: "." })[m]).join("");

test("colors, including repeated letters", () => {
  assert.equal(short("trained", "juniper"), ".Y.GYG.");
  assert.equal(short("flies", "flies"), "GGGGG");
  assert.equal(short("speed", "abide"), "..Y.Y");
  assert.equal(short("speed", "erase"), "Y.YY.");
  assert.equal(short("allow", "llama"), "YGY..");
  assert.equal(short("geese", "eject"), ".YG..");
  assert.equal(short("eerie", "there"), "Y.Y.G");
});

test("keyboard keeps the best color", () => {
  const best = keyMarks(["speed", "erase"], "erase");
  assert.equal(best.e, "hit");
  assert.equal(best.p, "miss");
});

test("win, loss and chances", () => {
  assert.deepEqual(CHANCES, { 5: 6, 6: 6, 7: 7 });
  assert.equal(status(Array(5).fill("roads"), "flies"), "playing");
  assert.equal(status(Array(6).fill("roads"), "flies"), "lost");
  assert.equal(status([...Array(5).fill("roads"), "flies"], "flies"), "won");
  assert.equal(status(Array(6).fill("package"), "juniper"), "playing");
  assert.equal(status(Array(7).fill("package"), "juniper"), "lost");
});

test("stats", () => {
  let s = addResult(emptyStats(5), true, 3);
  s = addResult(s, true, 6);
  s = addResult(s, false, 6);
  assert.deepEqual(s, { played: 3, won: 2, streak: 0, best: 2, spread: [0, 0, 1, 0, 0, 1] });
});

test("recent answers are skipped", () => {
  assert.equal(pickAnswer(["a", "b", "c"], ["a", "c"]), "b");
  assert.ok(pickAnswer(["a"], ["a"]));
});

test("word lists", () => {
  for (const n of [5, 6, 7]) {
    const answers = WORDS[n].answers.split(" ");
    const extra = WORDS[n].extra.split(" ");
    const all = [...answers, ...extra];
    assert.ok(answers.length > 2000);
    assert.equal(new Set(all).size, all.length);
    assert.ok(all.every((w) => new RegExp(`^[a-z]{${n}}$`).test(w)));
  }
  const five = WORDS[5].answers.split(" ");
  for (const w of ["flies", "roads", "emoji"]) assert.ok(five.includes(w));
  assert.ok(WORDS[6].answers.split(" ").includes("walked"));
  assert.ok(!WORDS[5].answers.includes("lmfao") && !WORDS[5].extra.includes("lmfao"));
});

test("swear words can be typed but are never the answer", () => {
  for (const w of ["fucks", "bitch", "shitty", "asshole", "bastard"]) {
    assert.ok(!WORDS[w.length].answers.split(" ").includes(w));
    assert.ok(WORDS[w.length].extra.split(" ").includes(w));
  }
});
