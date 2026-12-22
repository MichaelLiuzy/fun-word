// Pure game rules. No page code in here, so it is easy to test.

export const CHANCES = { 5: 6, 6: 6, 7: 7 };

// Returns one mark per letter: "hit", "near" or "miss".
export function score(guess, answer) {
  const marks = Array(guess.length).fill("miss");
  const left = {};

  // First pass: exact matches. Count the answer letters that remain.
  for (let i = 0; i < answer.length; i++) {
    if (guess[i] === answer[i]) marks[i] = "hit";
    else left[answer[i]] = (left[answer[i]] || 0) + 1;
  }
  // Second pass: right letter, wrong place. Each remaining letter counts once.
  for (let i = 0; i < guess.length; i++) {
    if (marks[i] !== "hit" && left[guess[i]] > 0) {
      marks[i] = "near";
      left[guess[i]]--;
    }
  }
  return marks;
}

// Best mark seen so far for each letter, used to color the keyboard.
export function keyMarks(guesses, answer) {
  const rank = { miss: 0, near: 1, hit: 2 };
  const best = {};
  for (const guess of guesses) {
    score(guess, answer).forEach((mark, i) => {
      const letter = guess[i];
      if (!(letter in best) || rank[mark] > rank[best[letter]]) best[letter] = mark;
    });
  }
  return best;
}

// "playing", "won" or "lost"
export function status(guesses, answer) {
  if (guesses.includes(answer)) return "won";
  return guesses.length >= CHANCES[answer.length] ? "lost" : "playing";
}

// Picks a random answer that was not used recently.
export function pickAnswer(answers, recent = [], random = Math.random) {
  const used = new Set(recent);
  const pool = answers.filter((word) => !used.has(word));
  const from = pool.length ? pool : answers;
  return from[Math.floor(random() * from.length)];
}

export function emptyStats(length) {
  return { played: 0, won: 0, streak: 0, best: 0, spread: Array(CHANCES[length]).fill(0) };
}

export function addResult(stats, won, tries) {
  const streak = won ? stats.streak + 1 : 0;
  return {
    played: stats.played + 1,
    won: stats.won + (won ? 1 : 0),
    streak,
    best: Math.max(stats.best, streak),
    spread: stats.spread.map((n, i) => (won && i === tries - 1 ? n + 1 : n)),
  };
}
