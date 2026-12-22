# Fun Word

A word guessing game for 5, 6 and 7 letters. It works offline once it is saved to your phone.

- 5 and 6 letters: 6 tries. 7 letters: 7 tries.
- Unlimited random games. If you run out of tries, it shows the answer.
- Each length keeps its own game and stats. Everything stays on the device.

## Deploy to Cloudflare

1. Cloudflare dashboard > **Workers & Pages** > **Create application**
2. Next to **Import a repository**, select **Get started**, then pick this repo.
3. Keep the project name `fun-word`. Leave the build command empty. The deploy command is `npx wrangler deploy`.
4. Select **Save and Deploy**.

After that, every push to `main` updates the site. The phone downloads an update when you open the game online, and shows it the next time you open it.

## Put it on an iPhone

1. Open the site in Safari, tap **Share**, then **Add to Home Screen**.
2. Open it from the new icon once while online.
3. Tap **?** and check that it says "Ready to play offline."

## Files

| File | What it does |
|---|---|
| `public/game.js` | Game rules |
| `public/app.js` | Screen, buttons, saved progress |
| `public/style.css` | Colors and layout |
| `public/words.js` | Word lists (generated) |
| `public/sw.js` | Offline copy |
| `scripts/build_words.py` | Builds the word lists |

## Change things

- Run locally: `npm run dev`
- Test the rules: `npm test`
- Make answers easier or harder: change `MIN_FREQUENCY` in `scripts/build_words.py`, then run
  `npm install && pip install wordfreq && npm run words`

If you add a file to `public/`, also add it to `FILES` in `public/sw.js`, or it will not work offline.

## Word sources

[wordlist-english](https://www.npmjs.com/package/wordlist-english) (SCOWL),
[an-array-of-english-words](https://www.npmjs.com/package/an-array-of-english-words),
and word frequencies from [wordfreq](https://github.com/rspeer/wordfreq).
