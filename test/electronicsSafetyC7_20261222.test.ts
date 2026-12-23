/**
 * Electronics Workbench: HOLD C7, the owner's "Add the card" (2026-12-22) [MD:D89].
 * Spec §13 item 10, a repeated unsafe action after a fault: stop. Lesson 1 teaches it
 * with a STOP-WORK DECISION card, and the guide leads to it.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LESSON_01 } from '../src/screens/lab/electronics/data/lesson01.ts';
import { GUIDE_01 } from '../src/screens/lab/electronics/pages/guides/guide01.ts';

const cards = LESSON_01.interaction.kind === 'cards' ? LESSON_01.interaction.cards : [];
const card = cards.find((c) => c.id === 'e01_card_fault_returns');

describe('C7: the same fault again means stop', () => {
  it('a critical card, between the wall-power card and the tube amplifier card', () => {
    assert.ok(card);
    assert.equal(card.critical, true);
    const ids = cards.map((c) => c.id);
    assert.equal(ids.indexOf('e01_card_fault_returns'), ids.indexOf('e01_card_exposed_supply') + 1);
    assert.equal(ids.at(-1), 'e01_card_tube_amp');
  });
  it('the right answer stops and reports; both "try again" answers are stop-work failures', () => {
    assert.equal(card!.correctId, 'c_stop_report');
    const by = Object.fromEntries(card!.choices.map((c) => [c.id, c]));
    assert.match(by.c_stop_report.text, /^Stop\. Switch it off, leave it unplugged, and report both blown fuses to a qualified technician\.$/);
    assert.match(by.c_stop_report.why, /The same unsafe result twice means the fault is still there, and trying again repeats the danger\./);
    assert.equal(by.a_try_again.dangerous, true);
    assert.equal(by.b_bigger_fuse.dangerous, true);
    assert.ok(!by.c_stop_report.dangerous);
  });
  it('the fuse is explained where the card first names it', () => {
    assert.match(card!.details[0], /fuse \(a small part that melts and breaks the circuit when too much current flows\)/);
  });
  it('the guide leads to the card and the screen guide counts four stop-work cards', () => {
    const step = LESSON_01.walkthrough.find((s) => s.id === 'pick_fault_returns');
    assert.deepEqual(step?.target, { control: 'e01_card_fault_returns', value: 'c_stop_report' });
    assert.deepEqual(GUIDE_01.map.taps.pick_fault_returns, ['ew.01.e01_card_fault_returns']);
    assert.ok(GUIDE_01.screen.seeing.includes('TRY IT holds nine decision cards. Four of them are marked STOP-WORK DECISION.'));
  });
});
