# Likeness

**Does this look like you?** Likeness learns your design taste from sites you love, then fixes any page to match it, and measures again to prove it.

Use it as a Chrome extension, in your terminal, or inside AI tools like Claude and Codex. No account and no AI key.

[![Your face and the page's face, with the four differences numbered](video/poster-3d.jpg)](video/likeness-3d-voice-1080p.mp4)

[Watch the film](video/likeness-3d-voice-1080p.mp4) · [Try it in your browser](https://likeness-extension.vercel.app)

## In Chrome
1. Download this repo (Code, then Download ZIP) and unzip it.
2. Open `chrome://extensions`, turn on Developer mode, press **Load unpacked** and choose the folder.
3. Press **Love it** on 3 sites and **Not me** on 2. No sites in mind? Pick from the samples.
4. Open the page you're building and press **Check this page**.
5. Press **Fix this page**. Then copy the CSS, or copy everything for your AI tool.

In My taste, **Save as DESIGN.md** turns your taste into the file coding agents read before they design.

## In your terminal
You need [Node 22 or newer](https://nodejs.org) and Chrome, Edge, Brave or Chromium.

```bash
npm install -g github:tanishqpandey1997-sketch/likeness
```

```bash
likeness love https://a-site-you-love.com     # do this for 3 sites
likeness no https://not-my-style.com          # 2 is a good start
likeness check localhost:3000                 # a website, localhost or an HTML file
likeness fix localhost:3000                   # write the CSS that fixes it
likeness design > DESIGN.md                   # your taste, ready for any AI
```

```
This doesn't look like you
1 of 4 habits match

1  Pill buttons
   Set button corners to 0px.
   Square buttons on 3 of 3 you love
   at a.btn  "See the collection"
```

`likeness fix <page> --css > fix.css` saves only the CSS. Your page's own files are never changed.

Add `--shot marks.png` for a picture with the problems marked, `--json` for data, or `--strict` to fail a build. `likeness help` lists the rest.

**Already use the extension?** In Saved, press **Save my taste as a file**, then run `likeness import likeness-taste.json`.

## With Claude
In Claude Code, add it as a tool:

```bash
claude mcp add likeness -- npx -y github:tanishqpandey1997-sketch/likeness mcp
```

Then ask: *"Make me a landing page in my taste, then fix it with Likeness."*

Prefer a skill? Copy `skills/likeness` into `~/.claude/skills/`.

## With GPT
In Codex:

```bash
codex mcp add likeness -- npx -y github:tanishqpandey1997-sketch/likeness mcp
```

In ChatGPT, or any other chat, run `likeness design` and paste the result. `likeness brief` gives a shorter version in plain words. `likeness check <page> --prompt` gives you a fix list to paste.

Other tools that support MCP can run the same command: `npx -y github:tanishqpandey1997-sketch/likeness mcp`.

## Why not just copy a site?
Many tools turn one website into a DESIGN.md, so your work ends up looking like that website. Others check every page against the same rules for everyone. Likeness finds what the sites *you* love have in common, leaves out what the sites you turned down do just as often, then fixes and re-checks the page.

## How a fix is proved
Each fix is applied on its own and the page is measured again. It stays only if:
- the habit now matches, or at least half of the wrong spots are gone (it says how many are left)
- no habit that matched before is broken
- no text drops below WCAG AA contrast because of it
- no headline or page spills over the edge

Anything else goes under "Left for you", with the reason. Moving a centred layout to the left, for example, needs a person.

We tried it on 10 well-known sites (Stripe, Linear, GitHub, Supabase, Vercel, Notion, Tailwind CSS, Resend, Framer and shadcn/ui) with one strict test taste. Matching habits went from 59 to 94 of 110. That measures habits, not beauty.

DESIGN.md follows the [open format from Google Labs](https://github.com/google-labs-code/design.md) and passes its checker with no errors or warnings.

## How it decides
- A habit is something at least 70% of the sites you love share (3 or more), unless the sites you turned down do it just as often.
- Something is avoided when at least half of the sites you turned down have it (2 or more) and at most a quarter of the ones you love do.
- The page's portrait is yours, changed only where it breaks a habit. The same face means every habit matches.
- Samples stop counting once you love 3 real sites.

## Limits
- It can't read photos, video or 3D.
- A fix changes how things look, not the layout. The CSS uses `!important` so it wins on the live page: move it into your own styles.
- It finds clear habits. It can't predict whether you will like a site: hiding one site at a time from a set of 8, its guesses were not reliable.

## Privacy
The extension keeps everything in your browser and reads a page only when you press a button. The terminal command keeps your taste in `~/.likeness/taste.json` and opens pages in a hidden Chrome with an empty profile, so it isn't signed in anywhere. If you connect it to an AI tool, that tool sees your taste and the results.

## Files
`engine.js` reads, learns and compares. `face.js` draws portraits. `panel.js` is the shared result view. `marks.js` draws on the page. `patch.js` fixes a page and proves it. `design.js` writes the DESIGN.md. `popup.*` is the extension window. `cli/` is the terminal command and MCP server, `skills/` the AI skill, `video/` the product film: `film3d.html` draws it with three.js (MIT) and `sound.py` makes the music and effects from code. The voice is Kokoro (Apache 2.0), an AI voice, through `voice.py`. `site/` is the landing page and `site/usability/` the usability test. Run `sh build.sh` after any change, to update the copies in `site/` and the download.

Run `npm test` to check the terminal command.

## Licence
MIT. The Geist font is under the SIL Open Font License (see `fonts/LICENSE.txt`).
