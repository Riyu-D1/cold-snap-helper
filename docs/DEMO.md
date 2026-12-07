# Demo video and submission plan

Research checked 7 Dec 2026. Judging: Creativity; Does it work?; How well you
explain it. This doc is mostly about the third criterion, which is where entries
quietly win or lose.

## What the research says

1. **The video may be the whole judgement.** Devpost: the demo video is often the
   first — sometimes only — thing judges see, because they may not have time to
   install/run the project. Checklist: app on screen within **10 seconds**, what it
   does and who it's for stated early, working project shown with realistic data,
   every judging criterion covered, clear audio/readable text, link plays logged-out.
   Source: https://info.devpost.com/blog/6-tips-for-making-a-hackathon-demo-video
2. **One-sentence identity before the story.** A judge who judged three hackathons
   in July 2026: biggest differentiators were whether the demo actually ran,
   whether the team said what it is in the first sentence, and whether scope
   matched the time. Teams opening with 40 seconds of context lost ground. Judges
   also score whether they can repeat your project to another judge an hour later —
   pick that sentence deliberately.
   Source: https://dev.to/kurbaitaev/what-judges-actually-score-notes-from-a-year-of-hackathon-judging-3p4l
3. **Proportions: demo ≈ half the runtime, intro tiny.** AngelHack: in 3 minutes,
   ~30s problem/solution, 90s live demo, 30s tech/hard part, 30s next steps. In 5
   minutes, extend the demo and next steps, **not** the introduction. One memorable
   moment beats a feature tour; narrate what *isn't* visible (backend logic) rather
   than describing clicks.
   Source: https://angelhack.com/blog/10-tips-to-help-you-rock-your-next-hackathon-demo/
4. **Honesty about limits and authorship raises scores.** JetBrains' judging-table
   interviews: be direct about what works, what doesn't, and how it extends — judges
   can tell when you talk around a missing feature. The dev.to judge asks every
   team "what part did you build?" and "what breaks first?" — clean answers score
   better than blur, which reads as hiding.
   Sources: http://blog.jetbrains.com/ai/2026/06/how-to-win-a-hackathon-notes-from-the-judging-table/
   and the dev.to piece above.
5. **AI disclosure: plain, specific, in "How we built it."** Code Battle (student
   hackathon): *"We used [tool] to [task]. We wrote [part] ourselves, and we
   changed [what] from the AI's version."* A team that can point to a bug it found
   and fixed in AI-suggested code sounds like it understands its project. Devpost:
   write the script/story in your own words, let AI only tighten — AI-written
   submissions all sound the same to judges who read many.
   Sources: https://codebattle.tech/blog/chatgpt-ai-in-hackathons/ and the Devpost guide.
6. **Failure modes to design against:** >1 minute of intro before the product
   appears (Devpost's "scrub test"); slides replacing the demo; placeholder data;
   private video or login-walled demo; sped-up audio; video/story/gallery telling
   different stories; generic AI prose; and — specific to this app — demoing only
   live data in a mild week (nothing happens) or only sample data (looks
   fabricated). Fix: **live first to prove it's real, labelled sample second to
   prove it's useful when it matters.**

**The sentence judges should repeat:** *"Cold Snap Helper turns your postcode into a
plain-English freeze/ice/snow risk for the week, a prep checklist for your
household, and a one-page plan you can print for the fridge."* Everything in the
video and description either earns that sentence or gets cut.

## Demo video outline — target ~4:00 (inside 3–5, buffer at both ends)

Record the app full-screen, zoomed so text is readable, notifications off, postcodes
pre-typed or pasted. Narrate in your own voice; add captions. No slide deck; at
most one architecture overlay for ~5 seconds.

| Time | On screen | Say / do |
|---|---|---|
| **0:00–0:12** | App already open, postcode box visible. Type the Barnet postcode live. | Hook + identity in one breath: "A weather forecast tells you it'll be −2°. It doesn't tell your gran whether to worry, what to buy, or who to call. Cold Snap Helper does — from just a postcode." (App on screen from second zero passes the scrub test.) |
| **0:12–0:35** | Barnet result loads: **LOW** risk week. | Problem + who: "Cold snaps hurt through burst pipes, icy falls and people living alone not preparing in time — and generic forecasts don't translate into actions for *your* house. This week in Barnet: low risk. Here's what that actually means…" Point at the plain-English summary, not raw numbers. |
| **0:35–1:15** | Scroll the 7-day view; answer personalisation prompts; checklist appears. | Prove it works end-to-end on **real live data**: "That's this week's real forecast for this postcode, turned into a day-by-day risk and a checklist matched to this household." Tick one item. Highlight 2–3 lines, don't read them all. |
| **1:15–1:55** | Cut to Inverness postcode → **HIGH** risk. Same flow, faster. | The memorable moment — *same country, same week, two different winters*: "Same week, Inverness: high risk. Different advice, different checklist — because the risk is local, not national." Creativity + does-it-work proof in one contrast. |
| **1:55–2:45** | Click **"Preview a severe cold snap (sample)"**. Keep the "sample / not a forecast" label visible; say it out loud. | Solve the mild-weather problem honestly: "If I only showed you a mild week, you'd never see the app do its real job. This labelled sample runs a severe week through the exact same risk engine…" Show risk escalating, checklist growing (pipes, heating, medication, check on a neighbour), then the **printable one-page plan**: "One page for the fridge — works in a power cut, works for someone who doesn't use apps." Linger 5 seconds; that's the emotional payoff. |
| **2:45–3:25** | Back to app; optional flow overlay: postcode → location → 7-day forecast → risk rules → checklist/plan. | How it works + disclosure, product still visible: "Under the hood: postcodes.io turns the postcode into a location, Open-Meteo gives the 7-day forecast — both free, no key — and my own risk rules translate temperature, snow and ice into LOW/MODERATE/HIGH and pick the checklist actions. I used [AI tool] for [specific tasks]; the risk thresholds, checklist logic and [other parts] are mine, and I tested [how]." Name the hardest decision — judges score named hard parts. |
| **3:25–3:50** | Severe-sample plan or HIGH result on screen. | Challenge, limit, next — honestly: "The hard part was [real challenge]. It's guidance, not an official warning — always check the Met Office. Next: official Met Office warnings and alerts before the cold arrives." |
| **3:50–4:00** | Home screen / plan. | Close on the repeatable sentence: "Cold Snap Helper: postcode in, plain-English risk, checklist and a printable plan out. Try your own postcode — link below." |

**Script rules:** write it before recording, read aloud timed; if over, cut setup,
never the demo, never speed up audio. Record a rough one-take as soon as the core
flow works and upload early — a rough video on time beats a polished late one.
Rehearse the first 30 seconds most; that's where the score is set.

## Submission description outline (Devpost story format)

Video and story tell the **same** story in the same order — judges cross-check.
Write in your own words; AI only to tighten.

- **Tagline (one line):** "Your postcode → this week's freeze, ice and snow risk in
  plain English, a prep checklist, and a printable one-page emergency plan."
- **Inspiration** (~80–120 words): forecasts give numbers, not actions; who that
  fails (older relatives, people living alone, anyone who needs the fridge-door
  version). True, concrete moment if you have one; don't invent a personal story.
  End with theme fit: winter emergency *preparedness*, before the emergency.
  Consider the UKHSA hook: cold-associated deaths peak ~5 days *after* the cold.
- **What it does** (~150 words + bullets): flow in order — postcode → 7-day
  LOW/MODERATE/HIGH with plain-English explanation → personalised checklist →
  printable plan. Include **"Try it: Barnet = LOW this week, Inverness = HIGH; or
  click 'Preview a severe cold snap (sample)'"** so a judge in a mild week still
  sees it work. State clearly the sample is labelled, not a forecast.
- **How I built it** (~150–200 words): data flow (postcodes.io → coordinates;
  Open-Meteo → forecast; risk engine → levels + checklist; printable plan). Why
  those APIs (free, no key, reliable). Then the disclosure table — where this
  criterion is won or lost:

  | I decided / wrote myself | Tools, libraries & APIs used | AI assistance — what it did, what I changed |
  |---|---|---|
  | e.g. risk thresholds, checklist rules, plain-English wording, what to cut | postcodes.io, Open-Meteo, framework/hosting | e.g. "Used [tool] to scaffold [X] and debug [Y]; I rewrote [Z], found and fixed [bug], verified with [tests]" |

  Fill truthfully and specifically. One concrete "I changed/fixed this from the
  AI's version" example beats a paragraph of reassurance.
- **Challenges I ran into** (~100 words): real ones only — demoing/testing a
  severe-weather tool in mild weather (solved with the labelled sample through the
  same engine), worst-day headline logic, thresholds that are neither alarmist nor
  complacent.
- **Accomplishments I'm proud of** (~60–80 words): end-to-end on live data for any
  UK postcode; Barnet/Inverness contrast; a plan that works offline on paper; test
  count **only if verified at submission time**.
- **What I learned** (~80–100 words): specific, not generic — designing for the
  moment of use (fridge door, power cut), why honest sample data beats a boring
  live demo, what thresholds taught you about false alarms vs missed warnings.
- **What's next** (~60 words): Met Office official warnings, opt-in alerts ahead
  of cold, council/community version, accessibility pass. Plus the honest limit:
  guidance only, not an official warning source.
- **Built-with tags + try-it links:** live app first, GitHub second. Gallery: 3–4
  screenshots in demo order (LOW, HIGH, severe-sample checklist, printable plan).
  Thumbnail 3:2, ≤5MB, showing the HIGH result or printable plan, not a logo.
  (Devpost submission steps: https://help.devpost.com/article/126-know-your-submission-steps)

## Pre-submission checklist

- [ ] Live app link opens **logged-out / private window**, no login, loads fast
      (warm it up before judging; free-tier cold starts look like "broken")
- [ ] Judge path works in <1 minute: Barnet → LOW, Inverness → HIGH, severe-sample
      preview, printable plan on one page
- [ ] Sample mode visibly labelled "sample / not a forecast" in app, video, description
- [ ] Video 3–5 min, public/unlisted (not private), plays logged-out, app visible
      in first 10s, captions on and corrected, audio clear, text readable at phone size
- [ ] GitHub repo **public**; README has one-sentence what-it-is, live link,
      screenshot, how to run locally, data sources, same tools-vs-hand-written disclosure
- [ ] No secrets/keys in repo; commit history shows work inside the hackathon window
- [ ] Devpost page proofread via "View": tagline, thumbnail, gallery order,
      built-with tags, try-it links — consistent with the video
- [ ] Description states tools used vs hand-written explicitly, in your own words —
      and you can explain any part of the code if asked
- [ ] Safety line present: guidance only, check Met Office / official warnings in a
      real emergency
- [ ] Submitted well before Sun 20 Dec 22:00 London — upload/processing time is the
      classic last-minute failure; submit a complete draft early, then improve
