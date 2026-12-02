/**
 * AUDIO COMMUNITY DIRECTORY (spec §5) — one screen, four compact
 * destinations: Directory · Forum · My Profile · Requests.
 *
 * Deliberately NOT a new bottom-navigation tab. The existing architecture is a
 * single native stack with a custom bottom nav rendered inside screens, and the
 * spec asks for another primary tab only if the architecture makes it
 * necessary. It does not: this is reached from Profile, and from the old
 * Pro Registry routes, which still resolve here.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { CommunityBadge, useCommunityInbox } from '../../features/directory/CommunityBadge';
import { badgeA11y } from '../../features/directory/inboxCounts';
import { directoryParams } from '../../features/notifications/communityRules';
import { Modal } from '../../components/DimModal';
import { colors, fonts } from '../../theme/tokens';
import { AlsoBlockChip, Banner, Chip, ChipWrap, Helper, Loading, PrimaryButton, SelfReportedNote, useSending, useSendingPer } from './directoryBits';
import { ExploreView } from './ExploreView';
import { MyProfileView } from './MyProfileView';
import { RequestsView } from './RequestsView';
import {
  blockMember,
  fetchPublicProfile,
  reportMember,
  takePrefetchedPublicProfile,
  fetchContactAllowance,
  sendContactRequest,
  type ContactAllowance,
  type PublicCredential,
  type PublicProfile,
  type ReportReason,
} from '../../features/directory/api';
import { NO_OPEN_TO_LINE, contactOffer, requestsLeftLine } from '../../features/directory/rules';
import { cardColumn } from '../../theme/readingColumn';
import { safeGoBack } from '../../lib/safeGoBack';
import { HomeOrBackKey } from '../../components/nav/HomeOrBackKey';
import { ScreenCircleMenu, goHome } from '../../components/nav/CircleMenu';
import { PlaceArt } from '../../components/nav/CircleMenuPanel';
import { menuClearance } from '../../components/nav/circleMenuPlaces';
import { setSampleDirectory } from '../../features/directory/sampleThreads';
import { setSampleForum } from '../../features/forum/sampleSwitch';
import { ChannelBadge } from './ChannelBadge';
import { KindPlate, type PlateKey } from './KindPlate';
import { fetchBadges } from '../../features/directory/kindsApi';
import { badgeLabel, type MemberBadge } from '../../features/directory/kinds';

type Tab = 'explore' | 'forum' | 'profile' | 'requests';
const TABS: { key: Tab; label: string }[] = [
  { key: 'explore', label: 'DIRECTORY' },
  { key: 'forum', label: 'FORUM' },
  { key: 'profile', label: 'MY PROFILE' },
  { key: 'requests', label: 'REQUESTS' },
];

/** Which tab a route's params ask for (a link can carry anything). */
function tabOf(params: unknown, requests: boolean): Tab | null {
  if (requests) return 'requests';
  const t = (params as { tab?: unknown } | undefined)?.tab;
  return t === 'forum' || t === 'profile' ? t : t === 'directory' ? 'explore' : null;
}

/** The forum's code loads the first time its tab opens, not with the directory. */
function loadForumHome() {
  return (require('./forum/ForumHomeView') as typeof import('./forum/ForumHomeView')).ForumHomeView;
}

export function AudioCommunityDirectoryScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute();
  // A tapped member alert lands here as `directory/requests/<id>` (owner
  // 2026-10-04). Validated: anything else opens the screen as before.
  const linked = directoryParams(route.params);
  const [tab, setTab] = useState<Tab>(tabOf(route.params, linked.requests) ?? 'explore');
  /** The conversation a tap asked for; RequestsView opens it once its list
   *  has loaded and finds it there, then hands it back (consumed once). */
  const [openThreadId, setOpenThreadId] = useState<string | null>(linked.thread);
  // A second tap while this screen is already open arrives as new params on
  // the same route (navigateToPath uses `pop: true`).
  // EVERY TAP COUNTS (toddler hunt 2026-10-14, #15). This keyed on the link's
  // TEXT, so tapping the same alert again — the same thread — matched the last
  // key and did nothing: no re-read, no new message. Each navigate hands the
  // route a NEW params object, so the object itself is the tap. RequestsView
  // hands the id back once used (openThreadId → null), so setting it again is
  // a change there: it re-reads the list, and the conversation it re-opens
  // re-reads its messages.
  const [memberToken, setMemberToken] = useState<string | null>(null);
  const params = route.params;
  const lastParams = useRef(params);
  useEffect(() => {
    if (lastParams.current === params) return;
    lastParams.current = params;
    const next = directoryParams(params);
    const wanted = tabOf(params, next.requests);
    // A tap that moves the screen closes an open member sheet first (bug pass
    // 2026-11-08, CODE-1-18): its Modal stayed up over REQUESTS, and the
    // conversation sheet RequestsView then opened could not present over it.
    if (wanted || next.thread) setMemberToken(null);
    if (wanted) setTab(wanted);
    if (next.thread) setOpenThreadId(next.thread);
  }, [params]);
  // The dev visual index's sample chat ends when the directory closes.
  useEffect(() => () => setSampleDirectory(false), []);
  // …and so does the forum's sample.
  useEffect(() => () => setSampleForum(null), []);
  // Kept mounted once opened: the search and the scroll survive a tab switch.
  const forumOpened = useRef(tab === 'forum');
  if (tab === 'forum') forumOpened.current = true;
  const ForumHome = forumOpened.current ? loadForumHome() : null;
  const inbox = useCommunityInbox();
  /** The tapped card's display name, so the sheet's title is right from its
   *  first frame instead of "MEMBER" until the profile read lands. */
  const [memberSeedName, setMemberSeedName] = useState<string | undefined>(undefined);
  const openMember = useCallback((token: string, name?: string) => {
    setMemberSeedName(name);
    setMemberToken(token);
  }, []);
  // [77] (2026-09-07): members blocked during this visit. The block model is
  // "neither party sees the other", so a blocked member must leave the Explore
  // results immediately, not at the next search.
  const [blockedTokens, setBlockedTokens] = useState<string[]>([]);
  // From the member sheet AND from Requests (hunt 11, 2026-10-04): Explore is
  // kept mounted with its last list up while it refreshes, so a block made in
  // Requests must reach it too — see RequestsView `onBlocked`.
  const markBlocked = useCallback(
    (t: string) => setBlockedTokens((prev) => (prev.includes(t) ? prev : [...prev, t])),
    [],
  );

  return (
    // The panes end above the MENU button (owner 2026-11-20).
    <View style={[st.root, { paddingTop: insets.top, paddingBottom: menuClearance(insets.bottom) - 8 }]}>
      <View style={st.header}>
        {/* Large text (build 36 tester, "Can't get back to main screen"): the
            ‹ grew past its fixed key and showed as a sliver. HomeOrBackKey
            caps the glyph (BACK_GLYPH_MAX_SCALE) and shows HOME when this
            back step lands on Home; the key never shrinks, the title wraps. */}
        <HomeOrBackKey
          alwaysHome
          onPress={() => goHome(navigation)}
          hitSlop={10}
          style={st.back}
          backStyle={st.backGlyph}
        />
        <View style={st.titleCol}>
          <View style={st.titleRow}>
            {/* The section's menu icon leads the title, as on the hubs (owner 2026-11-20). */}
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <PlaceArt place="comm" size={26} />
            </View>
          <Text accessibilityRole="header" style={st.title}>
            Audio Community
          </Text>
          </View>
          {/* Names the four tabs below (owner 2026-11-24); was the Academy's name. */}
          <Text style={st.sub}>Directory · forum · your profile · requests</Text>
        </View>
      </View>

      {/* A quiet segmented control (owner-approved mockup 2026-11-01). */}
      <View style={st.tabs} accessibilityRole="tablist">
        {TABS.map((t) => (
          <Pressable
            key={t.key}
            onPress={() => setTab(t.key)}
            hitSlop={{ top: 4, bottom: 4 }}
            style={[st.tab, tab === t.key && st.tabOn]}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === t.key }}
            aria-selected={tab === t.key}
            accessibilityLabel={
              t.key === 'requests' && badgeA11y(inbox) ? `${t.label}, ${badgeA11y(inbox)}` : t.label
            }
          >
            <View style={st.tabLabelRow}>
              <Text style={[st.tabText, tab === t.key && st.tabTextOn]}>{t.label}</Text>
              {/* Pending requests + unread messages (owner 2026-10-04). No
                  badge when the count is unknown — never a false 0. */}
              {t.key === 'requests' ? <CommunityBadge state={inbox} style={st.tabBadge} /> : null}
            </View>
          </Pressable>
        ))}
      </View>

      {/* Explore stays MOUNTED across tab switches (perf hunt 2026-10-03):
          unmounting it threw away the results, the search text and the
          filters, so every return from My Profile / Requests started over at
          a spinner and a fresh search. Hidden with display:none, and told it
          is inactive so it refreshes in the background when shown again.
          My Profile and Requests still mount fresh — their reloads (and My
          Profile's flush-on-leave) depend on it. */}
      <View style={tab === 'explore' ? st.pane : st.paneHidden}>
        <ExploreView onOpenMember={openMember} hiddenTokens={blockedTokens} active={tab === 'explore'} />
      </View>
      {ForumHome ? (
        <View style={tab === 'forum' ? st.pane : st.paneHidden}>
          <ForumHome active={tab === 'forum'} onOpenProfile={() => setTab('profile')} />
        </View>
      ) : null}
      {tab === 'profile' ? <MyProfileView /> : null}
      {tab === 'requests' ? (
        <RequestsView
          onBlocked={markBlocked}
          openThreadId={openThreadId}
          onOpenedThread={() => setOpenThreadId(null)}
        />
      ) : null}

      {/* The circle menu's MENU button (owner 2026-11-20), lit on this place.
          It lets every other touch through. */}
      <ScreenCircleMenu here="comm" />

      <MemberSheet
        token={memberToken}
        seedName={memberSeedName}
        onClose={() => setMemberToken(null)}
        onBlocked={markBlocked}
      />
    </View>
  );
}

/** A member's public profile, as seen from inside the app, plus the contact,
 *  block and report controls. This is the same projection the web page renders. */
function MemberSheet({
  token,
  seedName,
  onClose,
  onBlocked,
}: {
  token: string | null;
  /** The name on the card that was tapped — the title until the read lands. */
  seedName?: string;
  onClose: () => void;
  /** [77]: tell the host a token was blocked so Explore drops it right away. */
  onBlocked?: (token: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<{
    profile: PublicProfile;
    credentials: PublicCredential[];
    credentialsState: 'ok' | 'unavailable';
  } | null>(null);
  const [busy, setBusy] = useState(false);
  // The member's plate. Optional: unknown shows none, never a guess.
  const [sheetBadge, setSheetBadge] = useState<MemberBadge | null>(null);
  useEffect(() => {
    setSheetBadge(null);
    if (!token) return undefined;
    let alive = true;
    void fetchBadges([token]).then((m) => {
      if (alive) setSheetBadge(m.get(token) ?? null);
    });
    return () => {
      alive = false;
    };
  }, [token]);
  const sheetPlate = badgeLabel(sheetBadge);
  // M19 (2026-09-07): distinguish "loaded but null" (not-found / error) from
  // "still loading" — fetchPublicProfile resolves null on both, so the old
  // `busy || !p` guard span "Loading profile…" forever on a failed/missing load.
  const [settled, setSettled] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [sent, setSent] = useState(false);
  /** A report went through — acknowledged in the sheet (see the BLOCK note).
   *  'blocked' = the "Also block them" block went through too (#13). */
  const [reported, setReported] = useState<false | 'reported' | 'blocked'>(false);
  /** Reports that went through, so the report box starts the next one clean. */
  const [reportsSent, setReportsSent] = useState(0);
  /** BLOCK was tapped and is waiting for its confirmation. */
  const [confirmBlock, setConfirmBlock] = useState(false);
  // Per member (night pass 3): this sheet outlives each member, and one shared
  // lock left B's BLOCK dead while A's block was still out.
  const [blockingFor, runBlockFor] = useSendingPer();
  const blocking = blockingFor(token);
  /**
   * Which member is open NOW (bug hunt 2026-10-01). SEND REQUEST, SEND REPORT
   * and BLOCK answer after a round trip, and closing the sheet while one is out
   * resets `sent` / `reported` / `err` — then the late answer set them again.
   * Opening the NEXT member showed "Request sent" (and hid their SEND A
   * CONTACT REQUEST button), a report banner or the first member's error; a
   * late BLOCK closed the second member's sheet. Each answer checks this.
   */
  const liveToken = useRef(token);
  liveToken.current = token;

  // Load in an effect, never during render: calling a setter while rendering is
  // how you get an endless fetch loop the moment the fetch resolves.
  useEffect(() => {
    let alive = true;
    if (!token) {
      setData(null);
      setSent(false);
      setReported(false);
      setConfirmBlock(false);
      setErr(null);
      setSettled(false);
      // The composer and the report box close with the sheet (toddler
      // 2026-12-01). An alert tap closes the sheet while one is open (CODE-1-18),
      // and they stayed "open" here: the next member opened straight into a
      // contact request or a report.
      setContactOpen(false);
      setReportOpen(false);
      return;
    }
    setBusy(true);
    setSettled(false);
    // The read Explore started on press-IN, when there is one (one-shot: a
    // RETRY bumps reloadKey and finds none, so it always reads fresh).
    void (takePrefetchedPublicProfile(token) ?? fetchPublicProfile(token)).then((d) => {
      if (!alive) return;
      setData(d);
      setBusy(false);
      setSettled(true);
    });
    return () => {
      alive = false;
    };
  }, [token, reloadKey]);

  if (!token) return null;

  const p = data?.profile;

  return (
    <Modal accessibilityViewIsModal visible transparent animationType="slide" onRequestClose={onClose}>
      {/* No text input here, but the same bottom inset applies: BLOCK and
          REPORT are the last things in the sheet. */}
      <KeyboardAvoidingView style={st.sheetRoot} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[st.sheet, { paddingBottom: 14 + insets.bottom }]}>
          <View style={st.sheetHead}>
            {/* Same channel badge as the card that was tapped (Explore's LED:
                green = accepts contact requests). */}
            {p || (!settled && seedName) ? (
              <ChannelBadge
                name={p ? p.displayName : seedName ?? ''}
                led={p && contactOffer(p) === 'send' ? 'green' : 'off'}
                size={40}
              />
            ) : null}
            <Text accessibilityRole="header" style={[st.sheetTitle, st.memberTitle]}>
              {p ? p.displayName.toUpperCase() : !settled && seedName ? seedName.toUpperCase() : 'MEMBER'}
            </Text>
            {sheetPlate ? <KindPlate tone={(sheetBadge?.verifiedKind ?? 'graduate') as PlateKey} label={sheetPlate} /> : null}
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <Text style={st.close}>✕</Text>
            </Pressable>
          </View>

          {/* ⛔ THIS BODY HAS TO SCROLL.
              The sheet is a fixed `maxHeight: '90%'` View and its children —
              about text, up to six specialty chips, the meta line, the full
              credentials list, OPEN TO, SEND A CONTACT REQUEST, then BLOCK /
              REPORT and the self-reported note — were laid out straight into
              it. On a member with several credentials the moderation controls
              fell past the bottom: clipped on Android, off-screen on iOS. Those
              are the exact controls Apple 1.2 requires to be reachable, and
              reporting a member from the directory was impossible. */}
          <ScrollView
            style={{ flexShrink: 1 }}
            contentContainerStyle={{ paddingBottom: 4 }}
            keyboardShouldPersistTaps="handled"
          >
          {busy || !settled ? (
            <Loading label="Loading profile…" />
          ) : !p ? (
            <View style={{ gap: 14, paddingVertical: 8 }}>
              <Banner tone="warn">This profile couldn’t be loaded. It may have been removed, or your connection dropped.</Banner>
              <PrimaryButton label="Retry" onPress={() => setReloadKey((k) => k + 1)} />
            </View>
          ) : (
            <>
              {err ? <Banner tone="warn">{err}</Banner> : null}
              {sent ? <Banner tone="good">Request sent. You’ll see the reply under Requests.</Banner> : null}
              {reported === 'blocked' ? (
                <Banner tone="good">
                  Report received. We review reports and act on them. You will not hear from this member
                  again, and they are not told that you reported them.
                </Banner>
              ) : reported ? (
                <Banner tone="good">
                  Report received. We review reports and act on them. The other member is not told that you
                  reported them.
                </Banner>
              ) : null}
              {p.primaryArea ? <Text style={st.area}>{p.primaryArea}</Text> : null}
              {p.about ? <Text style={st.about}>{p.about}</Text> : null}
              {p.specialties.length ? (
                <ChipWrap>
                  {p.specialties.map((s) => (
                    <Chip key={s} label={s} />
                  ))}
                </ChipWrap>
              ) : null}
              <Text style={st.meta}>
                {[p.roles.join(' · ') || null, p.countryCode, p.region, p.languages.join(', ') || null]
                  .filter(Boolean)
                  .join('  ·  ')}
              </Text>

              {/* ── "WE DO NOT KNOW" IS NOT "NONE" (2026-09-18) ──────────────
                  This block used to be gated on `credentials.length` alone, so
                  a FAILED credentials read rendered identically to a member who
                  has earned nothing — and this page is what somebody sends a
                  prospective employer. Saying nothing, in a section headed
                  VERIFIED CREDENTIALS, reads as a statement that there are
                  none. */}
              {data.credentialsState === 'unavailable' ? (
                <>
                  <Text style={st.credHead}>VERIFIED CREDENTIALS</Text>
                  <Text style={st.cred}>
                    Couldn’t load this member’s credentials just now. This is not a statement that
                    they hold none. Please try again shortly.
                  </Text>
                </>
              ) : data.credentials.length ? (
                <>
                  <Text style={st.credHead}>VERIFIED CREDENTIALS</Text>
                  {data.credentials.map((c, i) => (
                    <Text key={`${c.credentialName}-${i}`} style={[st.cred, st.credItem]}>
                      {c.credentialName}
                      {c.levelOrTier ? ` · ${c.levelOrTier}` : ''}
                    </Text>
                  ))}
                </>
              ) : null}

              {p.openTo.length ? (
                <>
                  <Text style={st.credHead}>OPEN TO</Text>
                  <ChipWrap>
                    {p.openTo.map((o) => (
                      <Chip key={o} label={o} />
                    ))}
                  </ChipWrap>
                </>
              ) : null}

              {/* Contact ON with no Open To topics (bug pass 2026-11-08,
                  UI-2-03): the server refuses every purpose such a member has
                  not listed, so the composer had nothing to pick and a SEND
                  that never woke up. Say why instead of opening it. */}
              {sent || reported === 'blocked' ? null : contactOffer(p) === 'send' ? (
                <PrimaryButton label="SEND A CONTACT REQUEST" tone="green" onPress={() => setContactOpen(true)} />
              ) : contactOffer(p) === 'no-topics' ? (
                <Helper>{NO_OPEN_TO_LINE}</Helper>
              ) : null}

              {/* ── BLOCK ASKS FIRST, INSIDE THE SHEET (bug hunt 2026-09-29) ──
                  BLOCK acted on a single tap here, while the same control in
                  Requests confirms first — so one stray tap silently removed
                  a member from both directories. Same copy as Requests.
                  ⚠️ The confirm is drawn IN this sheet, not via confirmDialog:
                  on Android AppDialogHost is a sibling window that lands
                  BEHIND an open <Modal> (see ShareTermSheet), which would make
                  BLOCK a dead button. The report acknowledgement above is an
                  in-sheet banner for the same reason. */}
              {/* Blocked through the report: nothing left to block or report. */}
              {reported === 'blocked' ? null : confirmBlock ? (
                <View style={{ gap: 10 }}>
                  <Text style={st.credHead}>{`BLOCK ${p.displayName.toUpperCase()}?`}</Text>
                  <Helper>
                    They will not be able to contact you again, and neither of you will see the other in the
                    directory. Any open conversation closes.
                  </Helper>
                  <PrimaryButton
                    label="BLOCK"
                    tone="danger"
                    disabled={blocking}
                    onPress={() =>
                      runBlockFor(token, () =>
                        blockMember(token, true).then((r) => {
                          if (r.ok) onBlocked?.(token);
                          if (liveToken.current !== token) return;
                          setConfirmBlock(false);
                          if (!r.ok) return setErr(r.error);
                          onClose();
                        }),
                      )
                    }
                  />
                  <PrimaryButton label="CANCEL" onPress={() => setConfirmBlock(false)} />
                </View>
              ) : (
              <View style={st.row}>
                <Pressable
                  onPress={() => setConfirmBlock(true)}
                  hitSlop={6}
                  style={st.link}
                  accessibilityRole="button"
                  accessibilityLabel={`Block ${p.displayName}`}
                >
                  <Text style={st.linkText}>BLOCK</Text>
                </Pressable>
                <Pressable
                  onPress={() => setReportOpen(true)}
                  hitSlop={6}
                  style={st.link}
                  accessibilityRole="button"
                  accessibilityLabel={`Report ${p.displayName}`}
                >
                  <Text style={st.linkText}>REPORT</Text>
                </Pressable>
              </View>
              )}

              <SelfReportedNote />

              {/* KEYED BY MEMBER (bug pass 2026-11-08, P1 check): the
                  composer and the report box are per member, so a sheet that
                  moves on to the next member before an answer lands never
                  carries one member's words to another. */}
              <ContactSheet
                key={`contact-${token}`}
                open={contactOpen}
                onClose={() => setContactOpen(false)}
                openTo={p.openTo}
                onSend={(purpose, message) =>
                  sendContactRequest(token, purpose, message).then((r) => {
                    if (liveToken.current !== token) return r.ok;
                    setContactOpen(false);
                    if (!r.ok) {
                      setErr(r.error);
                      return false;
                    }
                    setErr(null);
                    setSent(true);
                    return true;
                  })
                }
              />
              <ReportSheet
                key={`report-${token}`}
                open={reportOpen}
                onClose={() => setReportOpen(false)}
                // "Also block them" (toddler hunt 2026-10-14, #13) — the same
                // step Requests has, only after the report went through. The
                // block runs even if the sheet closed meanwhile (it is what
                // the person asked for); only the on-screen answer is fenced
                // to this member. 'blocked' is what the SERVER did, never what
                // the chip said; a refused block keeps its own error up.
                // `detail` is trimmed in reportMember (CODE-1-28).
                onSend={(reason, detail, alsoBlock) =>
                  reportMember({ token, reason, detail }).then(async (r) => {
                    const b = r.ok && alsoBlock ? await blockMember(token, true) : null;
                    if (b?.ok) onBlocked?.(token);
                    if (liveToken.current !== token) return;
                    setReportOpen(false);
                    if (!r.ok) return setErr(r.error);
                    // A report that vanishes silently reads as one that was
                    // not received (bug hunt 2026-09-29; Requests says so too).
                    setErr(b && !b.ok ? b.error : null);
                    setReported(b?.ok ? 'blocked' : 'reported');
                    setReportsSent((n) => n + 1);
                  })
                }
                sentCount={reportsSent}
              />
            </>
          )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** §6.5: the purpose must be something the recipient actually offered, so the
 *  picker only ever shows THEIR Open To list. */
function ContactSheet({
  open,
  onClose,
  openTo,
  onSend,
}: {
  open: boolean;
  onClose: () => void;
  openTo: string[];
  onSend: (purpose: string, message: string) => Promise<boolean>;
}) {
  const insets = useSafeAreaInsets();
  const [purpose, setPurpose] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  /**
   * Requests left this week. null = unknown, which reads as ALLOWED: the
   * server enforces, and guessing "blocked" on a failed read would stop
   * someone contacting anybody at all (owner 2026-09-19).
   */
  const [allow, setAllow] = useState<ContactAllowance | null>(null);
  const [sending, runSend] = useSending();
  useEffect(() => {
    if (!open) return;
    let alive = true;
    void fetchContactAllowance().then((a2) => {
      if (alive) setAllow(a2);
    });
    return () => {
      alive = false;
    };
  }, [open]);
  // The labels come back from the server; the RPC wants the slug. Rebuilding it
  // the same way the database does keeps the two in step.
  const slug = (label: string) =>
    label
      .toLowerCase()
      .replace(/&/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  return (
    <Modal accessibilityViewIsModal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      {/* ⛔ KEYBOARD TRAP — the same shape pass 1 fixed in the 1:1 message
          sheet. Bottom-anchored Modal, multiline input, action buttons last,
          no scroller to drag the keyboard down and a scrim that is not
          pressable. The keyboard covered SEND and CANCEL, Return inserted a
          newline instead of dismissing, and on iOS the only way out was to
          background the app. These are the Apple 1.2 controls. */}
      <KeyboardAvoidingView style={st.sheetRoot} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[st.sheet, { paddingBottom: 14 + insets.bottom }]}>
          <Text accessibilityRole="header" style={st.sheetTitle}>
            SEND A CONTACT REQUEST
          </Text>
          {/* Never a sheet with no way forward (UI-2-03): the member sheet
              hides the button when there is nothing to choose, and this
              guard covers any other way in. No topics = the reason and
              CANCEL, never a box to type into and a SEND that cannot wake. */}
          {!openTo.length ? (
            <Helper>{NO_OPEN_TO_LINE}</Helper>
          ) : (
            <>
              <Helper>
                Choose what this is about. You can only pick something this member is open to. Keep it
                short and professional. Links and contact details are not allowed in a first message.
              </Helper>
              <ChipWrap>
                {openTo.map((o) => (
                  <Chip key={o} label={o} on={purpose === slug(o)} onPress={() => setPurpose(slug(o))} />
                ))}
              </ChipWrap>
              <TextInput
                style={st.input}
                value={message}
                onChangeText={setMessage}
                placeholder="Why you’re getting in touch"
                placeholderTextColor={colors.textMuted}
                multiline
                maxLength={500}
                accessibilityLabel="Your message"
              />
              {/* The weekly cap is worth naming only as it gets close — a
                  counter on every open would read as a warning about the user. */}
              {allow && allow.requestsLeftThisWeek <= 3 ? (
                <Text style={st.allowance}>{requestsLeftLine(allow.requestsLeftThisWeek)}</Text>
              ) : null}

              <PrimaryButton
                label="SEND REQUEST"
                tone="green"
                disabled={sending || !purpose || !message.trim() || allow?.requestsLeftThisWeek === 0}
                onPress={() => runSend(() => onSend(purpose ?? '', message.trim()).then((ok) => ok && setMessage('')))}
              />
            </>
          )}
          <PrimaryButton label="CANCEL" onPress={onClose} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const REASONS: { key: ReportReason; label: string }[] = [
  { key: 'spam', label: 'Spam' },
  { key: 'harassment', label: 'Harassment' },
  { key: 'solicitation', label: 'Solicitation' },
  { key: 'impersonation', label: 'Impersonation' },
  { key: 'other', label: 'Something else' },
];

function ReportSheet({
  open,
  onClose,
  onSend,
  sentCount,
}: {
  open: boolean;
  onClose: () => void;
  onSend: (reason: ReportReason, detail: string, alsoBlock: boolean) => Promise<unknown>;
  /** Goes up each time a report went through. */
  sentCount: number;
}) {
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState<ReportReason>('spam');
  const [detail, setDetail] = useState('');
  // A sent report starts the next one clean (bug pass 2026-11-08, CODE-1-28):
  // the last report's words and reason stayed in the box. A refused one keeps
  // them, so nothing typed is lost.
  useEffect(() => {
    if (sentCount === 0) return;
    setDetail('');
    setReason('spam');
  }, [sentCount]);
  /** On by default, as in Requests — see AlsoBlockChip. */
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [sending, runSend] = useSending();
  return (
    <Modal accessibilityViewIsModal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      {/* Keyboard trap — see the note on the contact composer above. */}
      <KeyboardAvoidingView style={st.sheetRoot} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[st.sheet, { paddingBottom: 14 + insets.bottom }]}>
          <Text accessibilityRole="header" style={st.sheetTitle}>
            REPORT THIS MEMBER
          </Text>
          <Helper>Reports go to Pro Audio Training Academy, not to the other member.</Helper>
          <ChipWrap>
            {REASONS.map((r) => (
              <Chip key={r.key} label={r.label} on={reason === r.key} onPress={() => setReason(r.key)} />
            ))}
          </ChipWrap>
          <TextInput
            style={st.input}
            value={detail}
            onChangeText={setDetail}
            placeholder="Anything else we should know (optional)"
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={1000}
            accessibilityLabel="Report details"
          />
          <AlsoBlockChip on={alsoBlock} onToggle={() => setAlsoBlock((v) => !v)} />
          <PrimaryButton
            label="SEND REPORT"
            tone="danger"
            disabled={sending}
            onPress={() => runSend(() => onSend(reason, detail, alsoBlock))}
          />
          <PrimaryButton label="CANCEL" onPress={onClose} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** The approved mockup's palette (Downloads/2026-11-01_COMMUNITY_CHAT_REDESIGN_MOCKUP.html). */
const P = {
  bg: '#0b0c0f',
  panel: '#121318',
  raised: '#181a21',
  line: '#24262e',
  line2: '#2e313b',
  text: '#f0f0f0',
  sub: '#a6a6ad',
  muted: '#7f818a',
} as const;

const st = StyleSheet.create({
  allowance: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: P.sub, marginTop: 4 },
  root: { flex: 1, backgroundColor: P.bg },
  pane: { flex: 1 },
  paneHidden: { display: 'none' },
  // ‹ key + title, as in the mockup: the glyph sits on the 18-pt gutter.
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 6, paddingRight: 18, paddingTop: 6, paddingBottom: 12 },
  back: { minWidth: 44, minHeight: 44, marginRight: 2, flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  titleCol: { flex: 1, minWidth: 0 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  backGlyph: { fontFamily: fonts.barlowRegular, fontSize: 26, color: P.sub },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 19, letterSpacing: 0.76, color: P.text },
  sub: { fontFamily: fonts.barlowMedium, fontSize: 12, color: P.muted, marginTop: 1 },
  // The segmented control: one panel, four equal segments, the chosen one raised.
  tabs: {
    flexDirection: 'row',
    marginHorizontal: 14,
    marginBottom: 12,
    padding: 3,
    backgroundColor: P.panel,
    borderWidth: 1,
    borderColor: P.line,
    borderRadius: 12,
  },
  tab: {
    flex: 1,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tabOn: { backgroundColor: P.raised, borderColor: P.line2 },
  tabText: { fontFamily: fonts.oswaldMedium, fontSize: 11.5, letterSpacing: 0.92, color: P.muted, textAlign: 'center' },
  tabTextOn: { color: P.text },
  tabLabelRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center' },
  // The amber count sits inline after REQUESTS.
  tabBadge: { marginLeft: 5, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 4 },
  sheetRoot: { flex: 1, backgroundColor: 'rgba(0,0,0,.75)', justifyContent: 'flex-end' },
  sheet: {
    // Tablet (owner 2026-09-29): the sheet rides centred at the card column
    // instead of spanning a 1024 pt iPad. No-op on a phone.
    ...cardColumn,
    maxHeight: '90%',
    backgroundColor: P.panel,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: P.line,
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  sheetTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 2, color: colors.amberLabel },
  // The member's name beside their badge: Oswald, white, like the card name.
  memberTitle: { flex: 1, minWidth: 0, fontSize: 16.5, letterSpacing: 0.8, color: P.text },
  close: { fontFamily: fonts.barlowMedium, fontSize: 18, color: P.sub, padding: 4 },
  area: { fontFamily: fonts.barlowSemiBold, fontSize: 13.5, color: colors.amber, marginTop: 10 },
  about: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20, color: P.text, marginTop: 10 },
  meta: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17.5, color: P.sub, marginTop: 8 },
  credHead: {
    fontFamily: fonts.oswaldMedium,
    fontSize: 11.5,
    letterSpacing: 1.8,
    color: P.muted,
    marginTop: 18,
    marginBottom: 6,
  },
  cred: { fontFamily: fonts.barlowSemiBold, fontSize: 14, color: P.text, marginTop: 2 },
  // A verified credential: a thin green rule, the card pill's colour.
  credItem: {
    marginTop: 6,
    paddingLeft: 10,
    borderLeftWidth: 2,
    borderLeftColor: 'rgba(55,224,95,.55)',
  },
  row: { flexDirection: 'row', gap: 16, marginTop: 8 },
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: { fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 1.3, color: P.sub },
  input: {
    backgroundColor: P.raised,
    borderWidth: 1,
    borderColor: P.line2,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontFamily: fonts.barlowRegular,
    fontSize: 14.5,
    color: P.text,
    marginTop: 10,
    minHeight: 80,
    textAlignVertical: 'top',
  },
});
