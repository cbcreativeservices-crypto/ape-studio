/**
 * Pro Audio Safety Lab, page group B: the two reference pages (spec §12,
 * DECISIONS S12). Reading pages: no credit, nothing scored, never blocking
 * (`reading: true` in groupB.ts, so NEXT counts them as read).
 *
 *   16 Ten principles of professional audio safety: the ten principles in
 *      data order (short name and the spec's line), then the footer.
 *   17 Pre-production safety checklist: the note first (an educational
 *      reminder, not a real-site sign-off), then BEFORE / DURING / AFTER WORK.
 *      A learner may tick items for practice; the ticks live in this page's
 *      memory only, are never saved and never count as credit.
 *
 * Words come from data/reference.ts; this file adds only section heads and
 * button words.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import type { PageCtx } from '../../kit/PagedLab';
import { Section, cardStyles } from '../../grounding/pages/DecisionCards';
import { CHECKLIST_NOTE, PREPRODUCTION_CHECKLIST, TEN_PRINCIPLES, TEN_PRINCIPLES_FOOTER } from '../data/reference';

const styles = cardStyles;

export const PRINCIPLES_TITLE = 'Ten principles of professional audio safety';
export const CHECKLIST_TITLE = 'Pre-production safety checklist';

export function SafetyPrinciplesPage(_: { ctx: PageCtx }) {
  return (
    <View style={styles.well}>
      <Section title="THE TEN PRINCIPLES">
        {TEN_PRINCIPLES.map((p, i) => (
          <View key={p.id} style={local.principle} accessible accessibilityRole="text" accessibilityLabel={`Principle ${i + 1}, ${p.title}: ${p.body}`}>
            <Text style={local.num}>{i + 1}</Text>
            <View style={local.principleBody}>
              <Text style={local.principleTitle}>{p.title}</Text>
              <Text style={local.principleText}>{p.body}</Text>
            </View>
          </View>
        ))}
      </Section>
      <View style={local.footer}>
        <Text style={local.brand}>{TEN_PRINCIPLES_FOOTER.brand}</Text>
        <Text style={styles.p}>{TEN_PRINCIPLES_FOOTER.note}</Text>
      </View>
    </View>
  );
}

export function SafetyChecklistPage(_: { ctx: PageCtx }) {
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const toggle = (id: string) =>
    setTicked((t) => {
      const n = new Set(t);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  return (
    <View style={styles.well}>
      <View style={local.note}>
        <Text style={local.noteHead}>READ THIS FIRST</Text>
        <Text style={local.noteText}>{CHECKLIST_NOTE}</Text>
      </View>
      <Text style={styles.p}>Tap an item to check it off for practice. Check marks are not saved and do not count toward the lab.</Text>
      {PREPRODUCTION_CHECKLIST.map((sec) => (
        <Section key={sec.id} title={sec.section.toUpperCase()}>
          {sec.items.map((it) => {
            const on = ticked.has(it.id);
            return (
              <Pressable
                key={it.id}
                onPress={() => toggle(it.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={it.text}
                accessibilityHint="Practice check mark only. Not saved."
                style={({ pressed }) => [local.item, on && local.itemOn, pressed && styles.choicePressed]}
              >
                <View style={[local.box, on && local.boxOn]}>
                  <Text style={local.tick}>{on ? '✓' : ''}</Text>
                </View>
                <Text style={[local.itemText, on && { color: colors.textPrimary }]}>{it.text}</Text>
              </Pressable>
            );
          })}
        </Section>
      ))}
      <Pressable
        onPress={() => setTicked(new Set())}
        disabled={ticked.size === 0}
        accessibilityRole="button"
        accessibilityState={{ disabled: ticked.size === 0 }}
        accessibilityLabel="Clear my practice check marks"
        style={({ pressed }) => [local.clear, ticked.size === 0 && local.clearOff, pressed && styles.choicePressed]}
      >
        <Text style={[local.clearText, ticked.size === 0 && { color: colors.textMuted }]}>CLEAR MY CHECKS</Text>
      </Pressable>
    </View>
  );
}

const local = StyleSheet.create({
  principle: { flexDirection: 'row', gap: 10, borderRadius: 10, borderWidth: 1, borderColor: '#2c2c33', backgroundColor: '#0f0f12', padding: 11 },
  num: { width: 22, color: colors.amber, fontFamily: fonts.oswaldSemiBold, fontSize: 17, lineHeight: 22, textAlign: 'center' },
  principleBody: { flex: 1, gap: 3 },
  principleTitle: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 12.5, letterSpacing: 1 },
  principleText: { color: colors.textPrimary, fontFamily: fonts.barlowSemiBold, fontSize: 15, lineHeight: 21 },
  footer: { borderTopWidth: 1, borderTopColor: '#26262d', paddingTop: 10, gap: 6 },
  brand: { color: colors.amber, fontFamily: fonts.oswaldMedium, fontSize: 12.5, letterSpacing: 0.8 },
  note: { borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,138,30,0.6)', backgroundColor: 'rgba(255,138,30,0.06)', padding: 11, gap: 5 },
  noteHead: { color: colors.orange, fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 1.4 },
  noteText: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 21 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 9, borderWidth: 1, borderColor: '#34343c', backgroundColor: '#121216', paddingHorizontal: 10, paddingVertical: 9, minHeight: 44 },
  itemOn: { borderColor: 'rgba(55,224,95,0.55)', backgroundColor: '#0f1a12' },
  box: { width: 22, height: 22, borderRadius: 5, borderWidth: 1.5, borderColor: '#6a6e78', alignItems: 'center', justifyContent: 'center' },
  boxOn: { borderColor: colors.green, backgroundColor: 'rgba(55,224,95,0.12)' },
  tick: { color: colors.green, fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 18 },
  itemText: { flex: 1, color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 20 },
  clear: { alignSelf: 'flex-start', minHeight: 44, borderRadius: 9, borderWidth: 1, borderColor: colors.amber, paddingHorizontal: 14, justifyContent: 'center' },
  clearOff: { borderColor: '#34343c' },
  clearText: { color: colors.amber, fontFamily: fonts.oswaldMedium, fontSize: 13, letterSpacing: 1 },
});
