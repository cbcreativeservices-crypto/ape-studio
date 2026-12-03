# Guided walkthrough: CALLOUT RULEBOOK for every lab (v1.1, 2026-11-29)

All rules below come from your decisions and your Delay pilot findings on 2026-11-29. Every future lab walkthrough (wave 1 effect labs, Fundamentals, the three new labs) must follow them. Each rule says how it is checked.

## The lesson from the "TIME twice" error

The rule "every control gets its own callout" was applied literally. The code saw the TIME key and its slider as two controls and wrote two cards that asked for the same action. A student sees one thing, TIME, so they did the same thing twice.

**What changes for all future work:**
1. **Write for what the student sees, not for how the code is built.** A key and its own slider are one control. One thing on screen gets one card.
2. **Read the whole tour in order before showing it.** The checks so far looked at each card on its own; nobody read the sequence the way a student meets it. A new test now fails if two cards in a row ask for the same action.
3. **Every finding becomes a written rule and a test,** not just a fix for one lab. That way wave 1 gets it right the first time.

## A. The first moment

1. **One popup only on a first visit.** The opening card replaces the old intro card. The Sound Safety warning comes at the first ▶, not on arrival. *(test: one first-visit surface)*
2. **The opening card must not intimidate.** It holds the lab name, one plain line on what they'll learn (≤ 90 characters), one inviting line, and START. It never names controls or screen parts the student hasn't seen. *(test: no ▸ ▶ ⓘ / IN / OUT / key names on it)*
3. **No "your …" for things the student hasn't met yet.** Say "the click", not "your click".
4. **GUIDE ME is easy to find:** a big spelled-out button on the lab page, and inside ⓘ. The "run it again" line belongs on the end card.

## B. What is lit and what is dimmed

5. **Dim everything except what's in focus:**
   - Tour card: only the element being explained.
   - Try step: the control plus the exact part of the display to watch.
   - NOTICE: only what to notice.
6. **Show the connection.** A control card always lights the control's readout AND the part of the display it changes.
7. **Moving any control under any card lights it, its readout and its display part,** for about 2 s.
8. **A control the card asks for must look live and ready:** full brightness, normal colors. An outline around a dimmed control isn't enough, and nothing is drawn over it. *(test)*
9. **Dimmed controls still work.** The dim never blocks a touch, Back or Home.

## C. Where the card sits

10. **The card never covers** what it talks about, the buttons it says to tap, the dock, or a key's slider with its − / +. *(test at 375×667 and 375×812)*
11. **The guide never moves the view:** no scrolling, folding or switching, even when a slider hits either end.
12. **Never ask for something the student can't see or use.** If a tray covers it, the card asks them to close the tray.

## D. Words

13. **Spell out every instruction:** what to tap, what opens, what to pick (the exact on-screen labels), then what changes and where to look.
14. **An instruction is never cut off or folded.** Only the rest of the NOTICE and the WHY can fold, and they open with ▾ READ MORE (rule 32).
15. **The text is always true for what's on screen.** No "already at 500 ms" unless it is. If a setting the step relies on was changed, the card asks to put it back, in order, with the control pulsing. *(test)*
16. **One control, one card. Never the same action twice in a row.** A key and its own slider are one control. *(test)*
17. **House copy rules apply:** plain words, American spelling, knowledge not skills, never "N of total".

## E. Flow

18. **A task moves on when the student does it,** within about ±4% on a slider and exact on choice keys. NEXT appears only on listening steps.
19. **A clear segue at the end of each task:**
   - a green ✓ DONE with one line on what they did;
   - then the NOTICE and WHY;
   - then a separated NEXT TASK block, whose controls light up about 2 s later.
20. **Anything the card says to tap, open, pick or slide pulses until done,** one target at a time, in the order the words name them. With reduced motion or Low-Light it shows a steady outline instead.
21. **Stuck for 20 s:** "Skip this step ›" and "Show me" appear. Show me never presses play, answers a quiz or picks a safety STOP, and never affects credit.
22. **A student who leaves halfway resumes once.** SKIP asks before skipping. There's no walkthrough on the LEARN and CHECK tabs.

## F. Process for each new lab

23. **Tour only on the lab's first page.** After that, every new control or idea gets its own callout when it first appears.
24. **Before handover:** read the whole tour and every step in order at 375×667, as a first-time student would. Check every line against what's actually on screen. Take screenshots. Run the full test suite.
25. **List every new or changed line for your review,** and only ship after your go. No publishing during store review.

26. **Describe the effect accurately.** An echo is an added copy, not the original sound coming back. Say "followed by a blue echo, a copy of it played a moment later", not "comes back".
27. **Explain every abbreviation the first time it appears:** FDBK (FEEDBACK), ms (milliseconds), BPM (beats per minute), dB (decibels). After that the short form is fine. *(test)*

28. **Complete a slider on release, then a 1 s beat to see the change.** A slider task is judged when the finger lifts, never mid-drag. Once it is done the card waits about 1 s before it changes: the control's readout and display part stay lit and the readout gets a brief green ✓. Taps on choice keys get the same beat. With reduced motion there is no flash, but the beat stays. *(test)*
29. **Ask for preconditions before the task.** When a step starts, anything its NOTICE needs (CLICK as the source, PING-PONG off, the 120 BPM tempo) that is not already so leads the instruction as a "First, …" line, and that control pulses first. The step does not count until it holds, so finishing the task always shows the real NOTICE. The "set it back" line on the NOTICE stays only as a fallback for a change made afterwards. *(test)*
30. **The next task waits for a beat or a tap.** After DONE, the card shows only the done line, NOTICE and WHY. The NEXT TASK block appears about 3 s later (this replaces the 2 s in rule 19), or at once when the student taps "NEXT TASK ›" at the card's foot. Its controls light only once it appears. *(test)*
31. **Never show a fix-it line that's already satisfied.** No "if it does not, …" lines. A value the task needs is asked for only while it is wrong (as the action alone: "First, tap FDBK and pick 0%."); otherwise the card starts with the real action ("Drag the TIME slider all the way up, to 500 ms."). *(test)*
32. **READ MORE opens the card.** When the NOTICE and WHY don't fit, the card shows a ▾ READ MORE button. Tapping it grows the card to show every word; it may cover the display and readouts while open (the student is reading), never a control, the dock or the slider. ▴ SHOW LESS, or the next card, puts it back. Never a tiny scroll window to work through. *(test)*
33. **Plain words, no arrows or symbols in the text.** Write the display parts as IN and OUT ("leaves at OUT", "on the OUT side"), never IN ▸ / ▸ OUT. Call the header key "the play button at the top" and say "tap it again to stop", never ▶ or ■. No → between values: write "to" or "then". Arrows and symbols stay on the buttons the card draws (NEXT ›, ‹ BACK, ▾ READ MORE), never in sentences. Owner 2026-11-30: arrows in the text "make it harder, not easier to read". *(test)*
34. **Age-13 English, like the glossary, for every explanation and direction.** Everyday words: "turns up / makes louder", not lifts or boosts; "turns down / makes quieter", not cuts or attenuates. No figurative verbs (packs, tames, colors, smears). When an audio term must be learned, say it plainly first, then give the term: "turns that tone down (a cut)". Short sentences, one idea each (about 20 words or fewer). Control and readout names stay exactly as on screen. Owner 2026-11-30: "all callouts must use age 13 level english (like in glossary) always for all explanations and directions."
35. **Band, frequencies, center frequency, not "tone".** A band is a group of frequencies. Its dot is the center frequency, the middle of the band. FREQ sets the center frequency. Say "tone" only for a real single-frequency signal (a test tone, SINE 440 Hz). The line graph under a display is the frequency graph (flat = the signal unchanged). "EQ curves" are the filter shapes (cut, pass, band-pass, shelf, bell). Owner 2026-12-01, a global app rule.
36. **Keep the house look.** The display is the same picture as every other lab: gray IN, the green stage, amber OUT, one center line. No new kinds of picture unless the owner asks. *(EQ, owner 2026-12-01: "no new concepts of how it looks/works")*
37. **Respect the center line.** Every wave swings evenly above and below its line, and every drawn part completes whole cycles in the window. *(owner: "RESPECT the center line!!!!")*
38. **The display reacts to everything the lesson teaches.** Every control the card asks the student to move, and the SOURCE, visibly changes the display, honestly, from the lab's own math. *(test)*
39. **Label the picture itself.** Every line, graph, scale and dot carries its name and units on the drawing: a title saying what it shows, word ends on the scale, a full Hz row like an RTA. All labels at least 9 pt.
40. **One thing at a time.** A tour card lights only what it explains and fully hides parts it does not explain yet (`TourCard.hide`). Only the current card's spots and pulses show (none linger after NEXT). *(test)*
41. **Spots come from the drawing.** Display parts register their own walk spots by name (useGuideRegion), never display fractions, which drift on other screen sizes.
42. **A card's slider is already on the lane** when the card opens (laneRequest.ts). Every continuous control the student is asked to move has its own slider, with its number and word on the readout. *(test)*
43. **Level in the level colors.** Any display that conveys level or dB (waves, bars, GR graphs, meters) uses the app's level color spectrum (levelColor.ts: blue when quiet to red when loud), never a solid color. *(Compression, owner 2026-12-02: "applied always to all of our step-by-step guide reviews of displays that are conveying level/dB")*
44. **Motion is the signal.** If something on the display moves, it is the sound itself flowing IN, through the stage, to OUT. Never a cursor sweeping over a picture that stays the same, and no decoration (dots, glows, pulses) that teaches nothing. *(Compression, owner 2026-12-02)*
45. **A source and settings that show every control.** Before the first review, step every control through every value on the starting source: each value must look different. The starting settings show the concept cleanly, slow enough to follow: an event crosses the display in about 2–3 s (Compression: one burst every 3 s, a 2.7 s crossing; label the drawing SLOW MOTION). *(Compression, owner 2026-12-02)*
46. **Words match the screen after every change.** After any display change, reread every card, caption, guide line and report sentence that describes it; a claim not checked on a phone (sound, timing) says NOT VERIFIED. *(Compression, owner 2026-12-02: "reread all your text. check for accuracy and context")*
47. **A limit line means one thing, at one level.** The THRESH (or ceiling) line is drawn at the same height everywhere it appears, across IN and OUT. Never add a second dashed line near it that means something else (a target, a prediction): it reads as a moved threshold. *(Compression, owner 2026-12-03: "EXPLAIN why you have put a threshold with dotted lines displaying on the output???")*
48. **Reduction is written as a negative, and one quantity has one color.** A gain-reduction scale reads 0 dB, −5 dB, −10 dB, −15 dB (minus sign and dB on every step). The same quantity (GR) has the same heading color on the graph and on the meter beside it. *(Compression, owner 2026-12-03: "Make sure it is written with the negative"; "the GR over the vertical gain reduction meter ... should be colored similarly")*
49. **Read every line as the learner, every time, and never ask if it is done.** After any change to a lab, dump EVERY line a student reads (tour cards, steps, the guided lesson, screen guides, captions, labels on the drawing) and read each one as a beginner: Is it true on the screen now? Does it teach one clear idea? Could it be read as the effect doing something it does not do (a compressor turns the LEVEL down; it never slows the sound, so slow motion is said about the drawing, in its own sentence)? Grammar, plain words, context with the card before and after. Then read them all a second time. Never ask the owner whether a lab is approved or whether to move to the next one. *(Compression, owner 2026-12-03: "NOTHING is slowing down. it is being turned down in level"; "Are you rereading your text (make a rule for every time to do so)"; "STOP ASKING ME IF YOUR DONE")*
50. **The starting settings are the best view of the idea.** What the lab opens on (source, every control, the drawing's scale) must make what the first cards describe easy to SEE, with nothing hidden, merged or too small. Before any review, look at the drawing at the starting settings and check that every line and part a card names is clearly visible and readable. If the true-to-scale picture hides it, change the scale (Compression: the wave box is drawn in dB, so THRESH −40 dB sits well clear of the center line). *(Compression, owner 2026-12-03: "the default should never make it hard to understand and see visually what is being described. NEW RULE"; "default should always be optimal")*
51. **Every meter works at the start.** At the starting settings every meter and readout shows something meaningful, with the sound OFF too (the web preview never plays sound): when nothing is measured it shows the MODEL, labelled MODEL, never a dark meter. Check each meter on the page, not only the drawing. *(Compression, owner 2026-12-03: "Vertical GR meter on far right does not show anything. Why did you not check this?")*
52. **A meter moves in time with the signal.** A meter beside a drawing lights only when the signal reaches its stage, not before, and falls back at the stage's own speed; it runs on the drawing's clock, never a still number. *(Compression, owner 2026-12-03: "why is the GR vertical meter static ... it should turn on once the signal hits the compressor ... NOT BEFORE")*
53. **Gain reduction is coloured by the level that leaves.** 0 dB of GR is the source peak's own colour; each dB deeper is that many dB quieter, so the colour cools toward blue. The GR graph and the GR meter share these colours. *(Compression, owner 2026-12-03: "loud (0 dB) should be the same color as original highest peak")*
54. **Always clarify: the sound AND the picture.** A size word alone (smaller, bigger, dips) is never enough: say what happens to the sound and how the display shows it, e.g. "lower in volume, shown smaller on OUT". Fix every line in the lab that does it, not just the one pointed out. *(Compression, owner 2026-12-03: "ALWAYS CLARIFY (new rule) ... so it comes out lower in volume, shown smaller in the display. Now go fix all the others")*
55. **Explain the reference point before any change to it.** Say what the starting point means before describing movement away from it: "starts at 0 dB: nothing turned down. The deeper it dips, the more is turned down", "1:1 turns nothing down", "at 0 dB MAKEUP adds nothing". Never "deeper means more" before 0 dB is explained. *(Compression, owner 2026-12-03: "explain always the reference point BEFORE any change to it (new rule). SO explain 0dB so then the 'Deeper means more' makes sense")*
56. **A highlighted part is not located in words.** When a card highlights a part, the card does not also say where it is ("under OUT", "at the right"): the highlight shows it, and the extra words break the sentence's flow. Name the part; let the highlight place it. Location words stay only in text with no highlight (the screen guide). *(Compression, owner 2026-12-03: "remove 'under OUT' it is visibly highlighted and this makes the text not read flowing (make new rule)")*
57. **Set up the next card before NEXT.** When the next card needs a setting from this one to be seen (RATIO shows nothing with THRESH high; SPEED shows nothing at RATIO 1:1), this card asks the student to set it ("Before NEXT, drag THRESH back down to −40 dB or lower …"), lights that control, and locks NEXT until it holds (TourCard `nextRequires`). *(Compression, owner 2026-12-03: "When the next step in the guide needs a previous setting to optimize (visual interaction) learning in the next step, have user set previous setting to desired setting for next before allowing [NEXT]")*
58. **Prefer descriptive words to vague or slangy ones.** Choose the term a learner with limited English understands without looking it up: "sound event", not "burst". Before using a word, ask: would a 13-year-old, or someone still learning English, need a dictionary for it? If yes, use the plainer, more descriptive phrase. *(Compression, owner 2026-12-03: "Sound Event is more descriptive and easier for a learner who does not speak English well to understand. Compared to 'Burst' which would make many learners go look up that word ... avoid open-ended and vague terms")*
59. **Every setting is checked against the display AND the processor.** Before any review, move every control and confirm the drawing and every readout change the way the processor really works, in context. Write the processor's truth sheet first and check each line on screen and in a test. *(Compression, owner 2026-12-03: "YOU MUST always check that adjusted settings are connected to display animations. And also that the logic of the processor must always be understood and be applied correctly in context to every readout. This session you have forgotten several times what compressors do and what they show. This must NOT happen anymore.")*

   **Compressor truth sheet** (pinned in test/walkthroughCompression section 17):
   - Only level OVER THRESH is turned down. At or under THRESH nothing changes; GR reads 0.
   - RATIO: 1:1 turns nothing down. Higher turns down more; at 20:1 the sound comes out close to THRESH (almost a wall, like a limiter). It is never pushed below THRESH.
   - ATTACK: how fast it starts turning down. Slower lets more of the start through: less GR, louder OUT.
   - RELEASE: how fast GR climbs back to 0 after the sound drops.
   - MAKEUP: turns everything up after the compressor. OUT is louder by exactly MAKEUP; GR does not change.
   - GR = how much is turned down right now; 0 dB = nothing. The GR graph and meter show it; OUT shows the result.
60. **Scale the drawing for understanding.** Pick the drawing's time (and level) scale so lengths read in proportion and every consequence fits: a short event looks short, and its whole result (the RELEASE tail) stays on screen. A fixed scale that cuts off the effect, or stretches a 50 ms sound across the screen, fails. Size the scale for the largest value of the control that sets the length (never follow it: rule 61), and name the span on the drawing. *(Compression, owner 2026-12-03: "On long releases, the tail end still must be shown ... show the length of .5 ms, 25 ms, 100 ms shorter ... going across the screen super long does not help"; "learn from this scaling change for visual learning optimization")*
61. **Never rescale to the control being taught.** If a drawing's scale follows a control, the control's own effect disappears: every RELEASE tail filled the same share of OUT, so 120 ms and 500 ms looked identical. Keep the scale FIXED across the control's whole range (sized for its largest value), so changing it visibly changes the length, height or position. Check: step the control through every value and confirm each one looks different on screen. *(Compression, owner 2026-12-03: "there is no visual difference between the length of 120 ms and 500 ms RELEASE ... this again goes against our learning first rule!"; "learn from this - new rule")*
Full lessons, the pre-review checklist (Part 4E) and the BUILDER CHECKLIST (Part 6): Downloads/2026-11-29_WALKTHROUGH_LESSONS_AND_BUILDER_GUIDE.md.
