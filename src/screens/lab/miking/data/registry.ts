/**
 * Miking Labs REGISTRY — metadata only (no lesson content), so the lab
 * catalog can read it in node without pulling the drawings in.
 *
 * Owner rule (2026-09-17, "NO placeholder rows"): a lab appears in the
 * catalog only when it has at least one lesson with status 'ready'. Lesson
 * ids are IMMUTABLE once live (they key the learner's progress).
 */
import type { MikingLabId } from '../engine/model/types.ts';

/**
 * `family` / `familyBlurb` (owner 2026-10-06): each READY lab is ONE tile on
 * the member Labs menu (labCatalog → Miking Techniques), named by its
 * instrument family, with a short plain line saying what is in it; the tile
 * opens that lab's lessons (MikingHub { lab }). "Those tiles … should be on
 * the member lab menu, not inside another menu." Family order IS this array's
 * order (Membranophones, Idiophones, Aerophones, Chordophones, Voice &
 * Ensemble, then the rest). A family appears only when its lab is ready
 * (readyLabs), so an unbuilt family is never shown or promised.
 */
export type MikingLabMeta = { id: MikingLabId; num: number; name: string; blurb: string; family: string; familyBlurb: string };
export type LessonMeta = { id: string; labId: MikingLabId; title: string; subtitle: string; status: 'ready' };

export const MIKING_LABS: readonly MikingLabMeta[] = [
  { id: 'drums', num: 1, name: 'Miking Lab 1: Drums', blurb: 'Place microphones on a drawn drum in side and top view — suggested starting points, safe clearance, studio or live, and what a second mic does. No sound plays; how each placement tends to sound is described in words.', family: 'Membranophones', familyBlurb: 'Miking drums — kit, hand, concert — and speaker cabinets' },
  { id: 'percussion', num: 2, name: 'Miking Lab 2: Cymbals & Percussion', blurb: 'Place microphones on drawn percussion that is struck, shaken or scraped — the kit’s cymbals, the cajón and hand percussion, hanging metal and the gong, the mallet keyboards and the electric pianos: how each one sounds, suggested starting points, the player’s whole motion, studio or live, and what a second mic or a direct signal does. No sound plays; how each placement tends to sound is described in words.', family: 'Idiophones', familyBlurb: 'Miking cymbals and percussion, from hi-hat to gong' },
  { id: 'winds', num: 3, name: 'Miking Lab 3: Winds', blurb: 'Place microphones on drawn wind instruments and their players — brass, saxophones, the flute, piccolo, clarinets, oboe and bassoon, the harmonica, the accordion and the pipe organ: how the lips, the reed, the air jet or the bellows start the sound, where it leaves (a bell, the first open holes, the embouchure, the reeds, the pipes), suggested starting points clear of the mouth, the hands, the bell, the slide, the keys, the breath, the bellows and the player’s movement, studio or live, and what a second mic does. No sound plays; how each placement tends to sound is described in words.', family: 'Aerophones', familyBlurb: 'Miking winds and brass, from trumpet to pipe organ' },
  { id: 'strings', num: 4, name: 'Miking Lab 4: Strings & Pianos', blurb: 'Place microphones on drawn string instruments, keyboards and harps and their players — guitars and their amps, the bowed strings, piano, harp and clavinet, and the lutes: suggested starting points that keep clear of the hands and the bow, studio or live, and what a second mic does. No sound plays; how each placement tends to sound is described in words.', family: 'Chordophones', familyBlurb: 'Miking strings and pianos, from guitar to harp' },
  { id: 'ensembles', num: 5, name: 'Miking Lab 5: Ensembles & Voice', blurb: 'Place microphones on drawn singers and ensembles — a lead vocal, rap, a singer at a guitar or piano, the string quartet and sections, mixed classical groups and the full orchestra: where the sound comes from, suggested starting points (measured from the lips for a voice; main pairs and the three-omni tree drawn whole for an ensemble), supports only where something is missing, studio or live, and what a second mic does. No sound plays; how each placement tends to sound is described in words.', family: 'Voice & Ensemble', familyBlurb: 'Miking voices and ensembles, from a lead vocal to the orchestra' },
  // Lab 6 is filled by groups (group 1: F01–F04 the Foley stage; group 6: F09,
  // F10 location and spatial; group 4: F11–F13 measurement): the blurb names
  // only what is built; later groups widen it as they land.
  { id: 'field', num: 6, name: 'Miking Lab 6: Foley, Field & Scientific', blurb: 'Microphones on a Foley stage, on location, in the field and for measurement, on drawn stages, sets, sites, benches and rooms. Foley: footsteps, cloth, props, impacts and a little water, with the performer’s whole movement kept clear. Location: speech with the camera’s frame, the boom, the body mic and the practical sounds of a scene. Spatial: pickup for headphones, surround and Ambisonics, with the channel maps that keep it right. Measurement: the chain and its field check — where a measurement mic or a meter goes for the question asked, and the honest label for the result. Safety in plain words. No sound plays; every position is a suggested starting point.', family: 'Foley, Field & Scientific', familyBlurb: 'Miking Foley, location, the field and measurement' },
  // Lab 7 is filled by groups (part 1 group 1: B01, B07, B06 desk and studio
  // voice; part 2 group 1: B09–B11 speech in sport; part 2 group 2: B12–B14
  // action pickup on fields and courts; part 2 group 3: B15–B17 arenas, moving
  // sources, complete coverage): the blurb names only what is built;
  // later groups widen it as they land.
  { id: 'broadcast', num: 7, name: 'Miking Lab 7: Sports & Broadcast', blurb: 'Microphones for speech on air and for sport, on drawn desks, booths, tables and lecterns, fields, diamonds and courts. On air: a host at a desk with a mic on an arm, a voice-over reader and a studio guest, a panel and a press conference, a presenter with a lav or a headset fitted with their agreement, a boom just outside the camera’s frame and the camera’s own mic, an anchor and a guest at a news desk, measured from the lips, every open mic counted and routed. Sport: commentators in a booth or at an open position, sideline and post-event interviews, coaches, officials and athletes where a mic is approved — the cough key and talkback, an official’s announcement with the private circuit kept closed. Then approved perimeter shotguns aimed into named zones, a tracked parabolic dish, fixed ambience and boundary mics, the coverage map with its handoffs and the headroom of the whole chain, every position approved and clear of play. Last, tracks, rings, mats, circuits, arenas and pools, a moving source past fixed mics, and the complete picture — commentary, action and audience as separate feeds, the stereo audience bed, the downmix and a fallback for every loss. Never provoking feedback; safety in plain words. No sound plays; every position is a suggested starting point.', family: 'Sports & Broadcast', familyBlurb: 'Miking for broadcast and sport — hosts, panels, body mics and booms, commentators, interviews, fields and courts, arenas and crowds' },
];

export const LESSONS: readonly LessonMeta[] = [
  { id: 'M01', labId: 'drums', title: 'Kick Drum', subtitle: 'Bass drum: inside, outside, one mic or two', status: 'ready' },
  { id: 'M02', labId: 'drums', title: 'Snare Drum', subtitle: 'Top, bottom, clamp or stand — and the hi-hat beside it', status: 'ready' },
  { id: 'M03', labId: 'drums', title: 'Rack and Floor Toms', subtitle: 'Under the cymbals: one mic for each tom, one for two, or none', status: 'ready' },
  { id: 'M09', labId: 'drums', title: 'Drum Overheads', subtitle: 'One mic or a pair above the kit — the floor-tom method, X/Y, ORTF and a spaced pair', status: 'ready' },
  { id: 'M10', labId: 'drums', title: 'Drum Room Mics', subtitle: 'The kit and its room — close, low in front, farther out, in the corners', status: 'ready' },
  { id: 'M11', labId: 'drums', title: 'Complete Kit Setups', subtitle: 'From one mic to every channel — plans, bleed, mono and routing', status: 'ready' },
  { id: 'M04a', labId: 'drums', title: 'Congas', subtitle: 'Quinto, conga and tumba: one mic, a pair, or one each — top or bottom', status: 'ready' },
  { id: 'M04b', labId: 'drums', title: 'Bongos', subtitle: 'A small pair: one mic between, two spots, or clip-ons', status: 'ready' },
  { id: 'M04c', labId: 'drums', title: 'Timbales', subtitle: 'Heads, rims and shells: one mic above, one per drum, or mics below', status: 'ready' },
  { id: 'M05', labId: 'drums', title: 'Djembe', subtitle: 'A goblet drum: one mic above first, a low mic only if it helps', status: 'ready' },
  { id: 'M06', labId: 'drums', title: 'Timpani', subtitle: 'Kettledrums: the main pickup, a shared spot, two drums or four', status: 'ready' },
  { id: 'M07a', labId: 'drums', title: 'Concert Bass Drum', subtitle: 'Orchestral bass drum on its stand: main pickup, one spot, never move the drum', status: 'ready' },
  { id: 'M07b', labId: 'drums', title: 'Concert Snare', subtitle: 'Orchestra and band snare: no spot, one spot, or a bottom mic', status: 'ready' },
  { id: 'M08', labId: 'drums', title: 'Headed Tambourine', subtitle: 'Head and jingles: held, shaken or mounted — one mic that covers the motion', status: 'ready' },
  { id: 'SPK', labId: 'drums', title: 'Amplified Speakers and Leslie', subtitle: 'Guitar and bass cabinets, and the rotary cabinet, miked from outside', status: 'ready' },
  { id: 'M12', labId: 'drums', title: 'Tonbak', subtitle: 'The Persian goblet drum: one head, many strokes', status: 'ready' },
  { id: 'M13', labId: 'drums', title: 'Tabla', subtitle: 'Two drums, one instrument: the dayan and the bayan', status: 'ready' },
  // Lab 4 (strings), in catalogue order: C01, C02, C03, C04, C05A–C, C06a/b, C07, C08, C09a–c, C10, C11, C12, C13, C14, C15.
  { id: 'C01', labId: 'strings', title: 'Acoustic Guitar', subtitle: 'Steel-string, twelve-string and nylon — near the 12th fret, then move', status: 'ready' },
  { id: 'C02', labId: 'strings', title: 'Electric Guitar', subtitle: 'The guitar amp: across the cone, close or back, front and rear', status: 'ready' },
  { id: 'C03', labId: 'strings', title: 'Resonator Guitar', subtitle: 'Square neck in the lap, round neck upright — the cone under the coverplate', status: 'ready' },
  { id: 'C04', labId: 'strings', title: 'Pedal Steel and Lap Steel', subtitle: 'Mic the amp; keep the pedals and knee levers clear', status: 'ready' },
  { id: 'C05A', labId: 'strings', title: 'Banjo', subtitle: 'A drumhead driven by a bridge — the head, the neck junction, or a clip', status: 'ready' },
  { id: 'C05B', labId: 'strings', title: 'Mandolin', subtitle: 'A-style or F-style — the neck junction, the opening, or a clip', status: 'ready' },
  { id: 'C05C', labId: 'strings', title: 'Ukulele', subtitle: 'A small instrument with a voice above it — the upper body, the hole, or a clip', status: 'ready' },
  { id: 'C06a', labId: 'strings', title: 'Upright Bass, Plucked', subtitle: 'In front just above the bridge, an f-hole, or a clip on the strings', status: 'ready' },
  { id: 'C06b', labId: 'strings', title: 'Upright Bass, Bowed', subtitle: 'In front, outside the bow’s sweep, an f-hole, a clip, or a section spot', status: 'ready' },
  { id: 'C07', labId: 'strings', title: 'Acoustic Bass Guitar', subtitle: 'A hollow-body bass: one mic, the pickup, and the lowest notes', status: 'ready' },
  { id: 'C08', labId: 'strings', title: 'Electric Bass', subtitle: 'Fretted and fretless: one woofer, room to breathe, mic and DI', status: 'ready' },
  { id: 'C09a', labId: 'strings', title: 'Violin and Fiddle', subtitle: 'In front and a little above, closer to the bow, or a clip on the violin', status: 'ready' },
  { id: 'C09b', labId: 'strings', title: 'Viola', subtitle: 'A stand in front, a cardioid aimed at one area, or a miniature', status: 'ready' },
  { id: 'C09c', labId: 'strings', title: 'Cello', subtitle: 'A foot from the bridge, farther back, or a clip on the strings', status: 'ready' },
  { id: 'C10', labId: 'strings', title: 'Harp', subtitle: 'Concert pedal and lever harps: board, pillar and the room', status: 'ready' },
  { id: 'C11', labId: 'strings', title: 'Piano', subtitle: 'Grand, baby grand and upright: lid, strings and soundboard', status: 'ready' },
  { id: 'C12', labId: 'strings', title: 'Clavinet', subtitle: 'The direct signal and the miked amp: two capture paths', status: 'ready' },
  { id: 'C13', labId: 'strings', title: 'Oud', subtitle: 'A fretless lute with a deep bowl: one mic at the upper face, closer in, or by the main rose', status: 'ready' },
  { id: 'C14', labId: 'strings', title: 'Sitar', subtitle: 'Low by the bridge, high by the neck — and the sympathetic strings', status: 'ready' },
  { id: 'C15', labId: 'strings', title: 'Saraswati Veena', subtitle: 'Over the top plate, out of the hand’s reach — the resonator, the drone, the yali', status: 'ready' },
  // Lab 2 (percussion), in catalogue order: I01a–e, I02, I03a–c, I04, I05a–d, I06a–c, I07, I08, I09, I10, I11a, I11b, I12.
  { id: 'I01a', labId: 'percussion', title: 'Hi-Hat', subtitle: 'Above the pair, away from the snare — or underneath on a clip', status: 'ready' },
  { id: 'I01b', labId: 'percussion', title: 'Ride Cymbal', subtitle: 'A spot over the bow, a mic a foot or two above, or one underneath', status: 'ready' },
  { id: 'I01c', labId: 'percussion', title: 'Crash Cymbal', subtitle: 'Overheads first — then above the plate, or underneath', status: 'ready' },
  { id: 'I01d', labId: 'percussion', title: 'Splash Cymbal', subtitle: 'On an arm or on top of a crash — a short cue among loud neighbors', status: 'ready' },
  { id: 'I01e', labId: 'percussion', title: 'China Cymbal', subtitle: 'Upright or turned over — above it, or under its lowest point', status: 'ready' },
  { id: 'I02', labId: 'percussion', title: 'Cajón', subtitle: 'A box you sit on: find the port first — front, back, or both — clear of the hands, the knees and the player’s path off the box', status: 'ready' },
  { id: 'I03a', labId: 'percussion', title: 'Handheld Shaker', subtitle: 'A moving source: one mic outside the arc, for strokes toward the mic or side to side', status: 'ready' },
  { id: 'I03b', labId: 'percussion', title: 'Egg Shaker', subtitle: 'No handle: one egg, two close, or hands apart — the grip is part of the sound', status: 'ready' },
  { id: 'I03c', labId: 'percussion', title: 'Maracas', subtitle: 'A pair, two arms: one mic centered on the heads, a spot each, or a singer’s pair', status: 'ready' },
  { id: 'I04', labId: 'percussion', title: 'Headless Tambourine and Jingles', subtitle: 'No head, just jingles: measure from the instrument as played, with a clear gap to the nearest stroke', status: 'ready' },
  { id: 'I05a', labId: 'percussion', title: 'Cowbell', subtitle: 'Struck steel: overheads first, a spot outside the stick’s path, open or muted', status: 'ready' },
  { id: 'I05b', labId: 'percussion', title: 'Claves', subtitle: 'Two sticks of wood: one cradled to ring, and never a mic between them', status: 'ready' },
  { id: 'I05c', labId: 'percussion', title: 'Woodblock', subtitle: 'Leave space under the block, then aim at the playing surface or the opening — the mic never goes into the slot', status: 'ready' },
  { id: 'I05d', labId: 'percussion', title: 'Güiro', subtitle: 'A scraped gourd: cover the whole stroke, both ways — never across the scraper’s path', status: 'ready' },
  { id: 'I06a', labId: 'percussion', title: 'Triangle', subtitle: 'A bent steel bar hung freely: attack, a long ring and the cutoff', status: 'ready' },
  { id: 'I06b', labId: 'percussion', title: 'Finger Cymbals', subtitle: 'A small pair, held still or worn by a dancer — attack, ring and the moving hands', status: 'ready' },
  { id: 'I06c', labId: 'percussion', title: 'Bar Chimes', subtitle: 'A row of graduated bars swept by hand — the whole sweep and its tail', status: 'ready' },
  { id: 'I07', labId: 'percussion', title: 'Vibraphone', subtitle: 'Metal bars, tubes and fans: one mic above, or a spaced or coincident pair', status: 'ready' },
  { id: 'I08', labId: 'percussion', title: 'Marimba', subtitle: 'Wooden bars over pipes, often four to five octaves wide: one mic, or a spaced or coincident pair', status: 'ready' },
  { id: 'I09', labId: 'percussion', title: 'Xylophone', subtitle: 'Hard, bright bars: one mic above, off-axis, or a spaced or coincident pair', status: 'ready' },
  { id: 'I10', labId: 'percussion', title: 'Glockenspiel', subtitle: 'Steel bars that ring long: a safe spot above the bars, why a close mic gets in the mallets’ way, one mic or two', status: 'ready' },
  { id: 'I11a', labId: 'percussion', title: 'Rhodes (Tine Piano)', subtitle: 'Mic the speaker it plays through, and compare it with the direct signal', status: 'ready' },
  { id: 'I11b', labId: 'percussion', title: 'Wurlitzer (Reed Piano)', subtitle: 'Two small oval speakers that face the player — a close mic in a narrow gap', status: 'ready' },
  { id: 'I12', labId: 'percussion', title: 'Gong', subtitle: 'Tam-tam or bossed gong: identify it, then a front view, a closer spot or the room', status: 'ready' },
  // Lab 3 (winds), in catalogue order: A01, A02, A03, A04a/b, A05a–d, A06 … A12.
  { id: 'A01', labId: 'winds', title: 'Trumpet and Flugelhorn', subtitle: 'A little off the bell’s axis, a more open view, or a clip on the bell', status: 'ready' },
  { id: 'A02', labId: 'winds', title: 'Trombone and Bass Trombone', subtitle: 'Above or beside the slide’s path, aimed across the bell — or a clip on the bell', status: 'ready' },
  { id: 'A03', labId: 'winds', title: 'French Horn', subtitle: 'A bell that faces back: a front mic that hears the room, or a mic beside the bell', status: 'ready' },
  { id: 'A04a', labId: 'winds', title: 'Tuba', subtitle: 'Bell up or bell front: above the bell, a little off to the side, or farther back', status: 'ready' },
  { id: 'A04b', labId: 'winds', title: 'Euphonium', subtitle: 'Bell up or bell front: above the bell toward its edge, a little off axis, or farther back', status: 'ready' },
  { id: 'A05a', labId: 'winds', title: 'Soprano Saxophone', subtitle: 'A straight horn: into the bell, above it toward the holes, or a clip far from the bell', status: 'ready' },
  { id: 'A05b', labId: 'winds', title: 'Alto Saxophone', subtitle: 'Above the bell toward the holes, into the bell, near the keys, or a clip', status: 'ready' },
  { id: 'A05c', labId: 'winds', title: 'Tenor Saxophone', subtitle: 'Above the bell, farther back and aimed a third of the way up the horn, or a clip', status: 'ready' },
  { id: 'A05d', labId: 'winds', title: 'Baritone Saxophone', subtitle: 'A big horn: above the bell, a mic as far away as the horn is long, and the lowest notes', status: 'ready' },
  { id: 'A06', labId: 'winds', title: 'Flute', subtitle: 'Metal or wooden — identify the design, then close, behind the head, in front, or a headset', status: 'ready' },
  { id: 'A07', labId: 'winds', title: 'Piccolo', subtitle: 'Half a flute, an octave up: the flute’s starting points, the ensemble’s main pair checked first, your ears protected', status: 'ready' },
  { id: 'A08a', labId: 'winds', title: 'Clarinet', subtitle: 'The B♭ clarinet: facing the holes a third of the way up from the bell, farther back, or a clip', status: 'ready' },
  { id: 'A08b', labId: 'winds', title: 'Bass Clarinet', subtitle: 'Bell and holes together: in front, a blend of body and bell, closer to the bell to compare, or a clip', status: 'ready' },
  { id: 'A09a', labId: 'winds', title: 'Oboe', subtitle: 'Facing the holes a third of the way up from the bell, a foot away, near the bell, or a clip', status: 'ready' },
  { id: 'A09b', labId: 'winds', title: 'Bassoon', subtitle: 'A third of the way down from the bell, a foot from the holes, high on the player’s right, or a clip', status: 'ready' },
  { id: 'A10', labId: 'winds', title: 'Harmonica', subtitle: 'Acoustic on a stand, a cupped harp mic to the PA, or a mic on the harp amp', status: 'ready' },
  { id: 'A11', labId: 'winds', title: 'Accordion', subtitle: 'Two sides, one moving: one mic in front, one for each side, or a mount that moves with it', status: 'ready' },
  { id: 'A12', labId: 'winds', title: 'Acoustic Pipe Organ', subtitle: 'A room-sized instrument: the main pair, a spot mic on one group of pipes, and what the stream and the PA need', status: 'ready' },
  // Lab 5 (ensembles and voice), group 1 — voice I, solo: E01, E03, E07 (the shared voice family, lessons/shared/voice).
  { id: 'E01', labId: 'ensembles', title: 'Lead Vocal', subtitle: 'Any voice, any style: about 15 cm in the studio, within 10 cm on stage — measured from the lips', status: 'ready' },
  { id: 'E03', labId: 'ensembles', title: 'Rap and Rhythmic Vocal', subtitle: 'Fast consonants and sudden peaks: a close, steady distance, an agreed space to move in, and no hand over the grille', status: 'ready' },
  { id: 'E07', labId: 'ensembles', title: 'Singer with Guitar or Piano', subtitle: 'One performer, two sources: one mic for both, or a vocal mic and an instrument mic — each hearing both', status: 'ready' },
  // Lab 5 (ensembles), arrays and orchestra (group 3): E11, E13, E14 — each on its own line.
  { id: 'E11', labId: 'ensembles', title: 'String Quartet and Sections', subtitle: 'A pair in front of the quartet, one support if needed — then the larger string sections', status: 'ready' },
  { id: 'E13', labId: 'ensembles', title: 'Mixed Classical Ensembles', subtitle: 'A chamber group or an orchestra: one main array first, the tree and its center, supports only where something is missing', status: 'ready' },
  { id: 'E14', labId: 'ensembles', title: 'Full Orchestra', subtitle: 'A main pair or a tree over the podium first — supports only where something is missing', status: 'ready' },
  // Lab 5 (ensembles and voice), group 2 — voice II, groups: E02, E04, E05, E06 (each lesson on its own line).
  { id: 'E02', labId: 'ensembles', title: 'Background and Harmony Vocals', subtitle: 'A handheld each about 4–8 cm from the lips and 3:1 apart, or one shared mic the singers balance by distance', status: 'ready' },
  { id: 'E04', labId: 'ensembles', title: 'Duets and Small Vocal Groups', subtitle: 'One mic with the singers matched, a figure-8 between two, a pair for a group — or a mic each, 3:1 apart', status: 'ready' },
  { id: 'E05', labId: 'ensembles', title: 'Choirs, Choruses and A Cappella', subtitle: 'A few feet out and a little above, aimed at the rows: the fewest area mics, 3:1 apart — or one main pair', status: 'ready' },
  { id: 'E06', labId: 'ensembles', title: 'Children’s Voices and Choirs', subtitle: 'Supervised and safe first: one pair before any close mic, aimed at the children’s mouths — shown from above', status: 'ready' },
  // Lab 5 (ensembles), group 4 — bands & stage plots: E09, E15, E08 (each lesson on its own line).
  { id: 'E09', labId: 'ensembles', title: 'Rhythm Sections and Complete Bands', subtitle: 'A band on a stage plot: arrange it first, the fewest mics that do the job, every open mic counted', status: 'ready' },
  { id: 'E15', labId: 'ensembles', title: 'Jazz Combo', subtitle: 'Every mic hears every player: one main pair, a few support mics, close mics or a mix of these — and the amp turned away', status: 'ready' },
  { id: 'E08', labId: 'ensembles', title: 'Acoustic Duos and Small Groups', subtitle: 'Players about equally far from one pair; a spot only for a reason, 3:1 between spots', status: 'ready' },
  // Lab 5 (ensembles), group 5 — sections: E10, E16, E12 (each on its own line).
  { id: 'E10', labId: 'ensembles', title: 'Horn Sections', subtitle: 'Brass and saxes together: one setup for the whole section, a mic for two players, or a close mic on each — the players make the balance', status: 'ready' },
  { id: 'E16', labId: 'ensembles', title: 'Jazz Big Band', subtitle: 'Rows of reeds and brass with a rhythm section: a main pair, section mics or a mic on every horn — the band makes the balance', status: 'ready' },
  { id: 'E12', labId: 'ensembles', title: 'Percussion Ensembles', subtitle: 'Stations of drums, mallets and small percussion: one main pickup first, as few support mics as possible, and the players’ movement covered', status: 'ready' },
  /* Lab 6 (field), group 1 — Foley stage: F01, F02, F03, F04 (each lesson on its own line). */
  { id: 'F01', labId: 'field', title: 'Foley Footsteps and Surfaces', subtitle: 'A shoe, a surface and a room: about 0.9–1.8 m out, aimed down at the steps, outside the whole movement', status: 'ready' },
  { id: 'F02', labId: 'field', title: 'Clothing and Body Movement', subtitle: 'A quiet sound, close to the room’s own noise: about 1–1.5 m from the moving fabric, or closer for detail, but clear of the whole movement', status: 'ready' },
  { id: 'F03', labId: 'field', title: 'Props and Object Handling', subtitle: 'Keys, paper, a door, a chair: the whole action first, from outside its path, then the part that makes the sound', status: 'ready' },
  { id: 'F04', labId: 'field', title: 'Impacts, Liquids and Textures', subtitle: 'A safe impact, a little water, a dry texture: outside the splash and the movement, the attack compared with the tail', status: 'ready' },
  /* Lab 6 (field), group 2 — perspective & field: F06, F08, F07, F05 (each lesson on its own line). */
  { id: 'F05', labId: 'field', title: 'Foley Perspective and Multiple Microphones', subtitle: 'One mic for the whole action, a room mic when it helps, a pair to follow movement across the picture — near and far are not the same as left and right', status: 'ready' },
  { id: 'F06', labId: 'field', title: 'Natural and Urban Ambience', subtitle: 'A listening point chosen by ear, about 1.5 m up and off every path — one mic or a pair, protected from the wind, checked in mono', status: 'ready' },
  { id: 'F07', labId: 'field', title: 'Wildlife and Distant Sounds', subtitle: 'From a permitted point outside the animal’s setback (keep-away) distance: a shotgun aimed at the call, a dish for one high-pitched call, a wider pickup for a group', status: 'ready' },
  { id: 'F08', labId: 'field', title: 'Moving Sounds and Pass-bys', subtitle: 'The path drawn first: a mic 2–4 m back, outside the space the moving source needs, fixed or tracked, with headroom for the whole pass — a vehicle pass planned on paper only', status: 'ready' },
  // Lab 6 (field), group 6 — location and spatial: F09, F10 (each lesson on its own line).
  { id: 'F09', labId: 'field', title: 'Location Speech and Practical Sounds', subtitle: 'A boom just above the frame, a body mic on the chest, a mic planted near the action — each on its own channel', status: 'ready' },
  { id: 'F10', labId: 'field', title: 'Spatial and Specialist Field Pickup', subtitle: 'Start from the listener’s position: a binaural head, an Ambisonic mic, a five-channel array — and the channel map that keeps every channel in order', status: 'ready' },
  /* Lab 6 group 4 — measurement core: F11, F12, F13 (one block; each lesson on its own line). */
  { id: 'F11', labId: 'field', title: 'Measurement Microphones and Calibration', subtitle: 'The question first, the right mic for the sound field, the right power, a check before and after — and a label that says what kind of result it is', status: 'ready' },
  { id: 'F12', labId: 'field', title: 'Sound Level and Environmental Noise', subtitle: 'A clear question and time window, the height the method sets, an open or facade position — and a conclusion the evidence supports', status: 'ready' },
  { id: 'F13', labId: 'field', title: 'Room Acoustics and Reverberation', subtitle: 'The room alone or the sound system in the room, seats that differ, a decay measured above the background noise — T20, T30 and EDT kept apart', status: 'ready' },
  /* Lab 6 group 5 — systems, products and sensors: F14, F15, F16 (one block; each lesson on its own line). */
  { id: 'F14', labId: 'field', title: 'Loudspeaker and Sound System Measurement', subtitle: 'The question first, the signal tap and the delay written down, the distance kept the same — seats sampled one source at a time', status: 'ready' },
  { id: 'F15', labId: 'field', title: 'Machinery and Product Sound', subtitle: 'A guarded device, a safe boundary, whole cycles from the same positions — and only the claims the setup can support', status: 'ready' },
  { id: 'F16', labId: 'field', title: 'Scientific Arrays and Specialized Sensors', subtitle: 'A marked origin, one clock, the right spacing — which sensor hears the sound first, no guess about where it came from, each medium in its own units', status: 'ready' },
  // Lab 7 (broadcast), group 1 — desk and studio voice: B01, B07, B06 (each lesson on its own line).
  { id: 'B01', labId: 'broadcast', title: 'Radio, Podcast and Studio Hosts', subtitle: 'A broadcast dynamic about 10–15 cm from the lips on a desk arm — a mic and a channel for each host', status: 'ready' },
  { id: 'B07', labId: 'broadcast', title: 'Voiceover, Narration and Broadcast Guests', subtitle: 'Close and dry, or a little farther back to let some of the room in — the script, the guest’s real mic, and a return without the guest’s own voice', status: 'ready' },
  { id: 'B06', labId: 'broadcast', title: 'Panels, Press Conferences and Groups', subtitle: 'A gooseneck mic for each person, the lectern mic a little off the mouth’s line — the fewest open mics, and every voice sent only where it is needed', status: 'ready' },
  // Lab 7 (broadcast), group 2 — body-worn and camera: B05, B04, B02 (each lesson on its own line).
  { id: 'B05', labId: 'broadcast', title: 'Lavalier, Headset and Concealed Pickup', subtitle: 'A lav on the sternum about 12–25 cm from the lips, or a headset by the corner of the mouth — fitted with the wearer’s agreement', status: 'ready' },
  { id: 'B04', labId: 'broadcast', title: 'Boom and Camera-Mounted Pickup', subtitle: 'A boom just outside the widest frame, aimed at the mouth — and the camera’s own mic, as far away as the camera', status: 'ready' },
  { id: 'B02', labId: 'broadcast', title: 'News Anchors and Seated Interviews', subtitle: 'A centered lav about 12–25 cm from the lips, a boom just outside the frame, a desk mic where the shot allows — a channel for each speaker', status: 'ready' },
  // Lab 7 (broadcast), group 3 — field and audience: B03, B08 (each lesson on its own line).
  { id: 'B03', labId: 'broadcast', title: 'Field Reporters and Handheld Interviews', subtitle: 'One handheld at chest height between two people, moved to whoever speaks when it is loud — a wind cover on the mic, and everyone kept clear of traffic', status: 'ready' },
  { id: 'B08', labId: 'broadcast', title: 'Broadcast Audience and Event Space', subtitle: 'One crowd mic, a pair, or a mic for each of two zones: raised over the seats, aimed at faces and away from the PA — and never sent to the PA', status: 'ready' },
  // Lab 7 · part 2 · G1 — speech in sport: B09, B10, B11 (each lesson on its own line).
  { id: 'B09', labId: 'broadcast', title: 'Commentators and Announce Positions', subtitle: 'A headset boom at the outside corner of the mouth, or a lip ribbon mic with its guard on the upper lip — a channel for each voice, every signal route checked', status: 'ready' },
  { id: 'B10', labId: 'broadcast', title: 'Sideline and Post-Event Interviews', subtitle: 'One handheld moved to the mouth before the answer starts — a body mic or a boom when there is time, inside the approved area', status: 'ready' },
  { id: 'B11', labId: 'broadcast', title: 'Athletes, Coaches and Officials', subtitle: 'Get approval before any mic goes on: a chest mic or a headset where allowed, the officials’ private circuit never on air, a fallback ready', status: 'ready' },
  /* Lab 7 · part 2 · G2 — action pickup on fields and courts: B12, B13, B14 (one block; each lesson on its own line). */
  { id: 'B12', labId: 'broadcast', title: 'Parabolic and Tracked Action Pickup', subtitle: 'The bowl helps the highs on its axis: the focus the maker specifies, small turns inside an approved arc, and a planned handoff', status: 'ready' },
  { id: 'B13', labId: 'broadcast', title: 'Field and Diamond Sports', subtitle: 'From an approved place: a perimeter shotgun aimed at one zone, a dish that follows the action, a fixed ambience bed — and a coverage map that shows the gaps', status: 'ready' },
  { id: 'B14', labId: 'broadcast', title: 'Court, Racket and Ice Sports', subtitle: 'Outside the clear space, aimed at the contact height: perimeter and compact mics, the floor boundary, approved planted mics — sound in the air kept apart from vibration in the structure', status: 'ready' },
  /* Lab 7 · part 2 · G3 — arenas, moving sources, complete coverage: B15, B16, B17 (one block; each lesson on its own line). */
  { id: 'B15', labId: 'broadcast', title: 'Track, Gymnastics and Combat Sports', subtitle: 'Fixed detail from approved places, a stable venue view — starts, landings, rings and mats kept clear, sound in the air kept apart from vibration in the structure', status: 'ready' },
  { id: 'B16', labId: 'broadcast', title: 'Motorsport, Equestrian and Aquatic Events', subtitle: 'A source that moves past a fixed mic: approved places, the aim across or along the path, headroom for the nearest pass — and no improvised mic on a horse', status: 'ready' },
  { id: 'B17', labId: 'broadcast', title: 'Crowd and Complete Sports Coverage', subtitle: 'Commentary, action and audience as separate feeds: a stable audience bed, extra inputs only for real gaps, every output checked by ear — and a backup for every feed that could fail', status: 'ready' },
];

/** Labs with at least one ready lesson — the only ones the catalog lists. */
/**
 * Where a newcomer begins in each family (beginner waves 2026-11-15, MK-04;
 * owner: "build waves 1 thru 3"). A family hub opened on a long paragraph and
 * never said where to start; ONE line under its heading now names this lesson.
 * A suggestion only: every lesson stays open, in any order.
 */
export const START_LESSON: Readonly<Record<MikingLabId, string>> = {
  drums: 'M01',
  percussion: 'I01a',
  winds: 'A01',
  strings: 'C01',
  ensembles: 'E01',
  field: 'F01',
  broadcast: 'B01',
};

/** The hub's start line for a family, or '' when its start lesson is not ready. */
export function hubStartLine(labId: MikingLabId): string {
  const id = START_LESSON[labId];
  const l = LESSONS.find((x) => x.id === id && x.labId === labId && x.status === 'ready');
  return l ? `New to miking? Start with ${l.title}; modules 1 and 2 give you the foundation.` : '';
}

/** The hub's one note, right under its heading (MK-06): it used to sit under
 *  every tile, where a beginner never scrolls, and told a silent learner to
 *  listen. The safety point (real mics placed with the player stopped) stays. */
export const HUB_NOTE = 'Suggested starting points, not rules. Silent drawings: no sound plays. Place real mics with the player stopped.';

export function readyLabs(): MikingLabMeta[] {
  return MIKING_LABS.filter((l) => LESSONS.some((x) => x.labId === l.id && x.status === 'ready'));
}

export function lessonsOf(labId: MikingLabId): LessonMeta[] {
  return LESSONS.filter((x) => x.labId === labId && x.status === 'ready');
}

export function lessonMeta(id: string): LessonMeta | undefined {
  return LESSONS.find((x) => x.id === id);
}

export function labMeta(id: string): MikingLabMeta | undefined {
  return MIKING_LABS.find((l) => l.id === id);
}
