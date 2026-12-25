/**
 * Screen guide — page 21, "Game audio today". Pure data (the guide test
 * loads it under node). Voice: to the student, about THIS screen. The page
 * is on the rack: TOPIC sets the scene up for one section at a time.
 */
import type { ScreenGuide } from '../../../../../features/lab/screenGuide/types.ts';

export const G21: ScreenGuide = {
  intro: {
    learning: 'Game audio today: implementation beside sound design, sound made by rules, spatial tools, adaptive music, testing, accessibility, and three ways AI can be used.',
    start: 'Choose a TOPIC, then read its section. The scene then shows what this lab has for that topic. The two checks at the end complete this page.',
  },
  seeing: [
    'You are looking at the courtyard and the workshop, with a strip under them. Which strip it is depends on the TOPIC.',
    'The line at the top of the text says what the scene shows now. Each section title names its TOPIC.',
    'Four words on this page can be tapped. Two of them are real tools, given as examples of what a tool can do.',
  ],
  control: [
    'TOPIC opens RULES, SPACE, MUSIC, ACCESS, TEST and AI. Each one stops what plays and sets the scene up again.',
    'The next key is the topic’s own action, such as BURST or GUIDE LINE. AI has none. SPEED is there only on RULES, SPACE and TEST, where the generator runs.',
    'Tap an answer in each CHECK YOURSELF card. After a wrong answer you can try again.',
  ],
  changes: [
    'RULES: SPEED changes the hum’s pitch and level. As it rises, the rings get closer together. The hum is a fixed loop: nothing in this lab is procedural.',
    'SPACE shows the wall’s treatment, MUSIC the bars and a waiting change, ACCESS a sign and a caption, TEST the voices stolen in a burst.',
    'AI shows nothing, because the lab has no AI. Every sound here is built once in the app, then played as a fixed file.',
  ],
  teaches: [
    'Implementation is its own kind of knowledge: when a sound plays, what changes it and what it costs.',
    'Procedural audio uses synthesis and rules a designer wrote. It is a different thing from generative AI.',
    'AI can create sounds before release, help with authoring, or generate sound while the game runs. A team weighs control, whether the result repeats, where the material came from, and cost.',
  ],
  tryThis: [
    'Choose RULES and move SPEED. The fixed loop already contains the hum. Say what a procedural version would have to make while the game runs.',
    'Choose TEST and press BURST twice. Read the log: which voices were taken first, and why?',
  ],
};
