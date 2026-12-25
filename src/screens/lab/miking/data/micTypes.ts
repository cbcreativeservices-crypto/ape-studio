/**
 * Microphones BY PROPERTY (lesson L96: "chooses a microphone by properties
 * rather than by brand"). Each type is generic; its SIZE comes from a named
 * model's own documentation, kept in `examples` and every `prov` as the
 * INTERNAL record only — owner ruling 2026-10-04: no brand or model name is
 * shown to the learner. Mics are drawn as generic types, never a brand's
 * likeness. Pure data.
 *
 * Source keys: docs/labs/miking/kick/SOURCES.md and SOURCES_SHARED.md.
 * Reference point: the mic's FRONT (grille front; element end of a boundary
 * plate) — not its acoustic centre (Kick L39; GEOMETRY_PROPOSAL §5).
 */
import type { MicType } from '../engine/model/types.ts';
import { KIT_MIC_TYPES } from './micTypesKit.ts';
import { CONCERT_MIC_TYPES } from './micTypesConcert.ts';
import { STRINGS_MIC_TYPES } from './micTypesStrings.ts';

const generic = { kind: 'sourced', src: 'WP-MIC', quote: 'a superposition of an omnidirectional (pressure) and a figure-8 (pressure gradient)' } as const;

export const MIC_TYPES: Record<string, MicType> = {
  // Lab 1's kit-level lessons (overheads, room, complete kit): micTypesKit.ts.
  ...KIT_MIC_TYPES,
  kickDynSuper: {
    id: 'kickDynSuper',
    label: 'End-address dynamic, large head, supercardioid',
    short: 'DYN · SUPER',
    transducer: 'dynamic',
    address: 'end',
    patterns: [{ id: 'supercardioid', label: 'supercardioid', prov: { kind: 'sourced', src: 'S-B52-UG', quote: 'Supercardioid' } }],
    body: {
      length: { mm: 113.0, prov: { kind: 'sourced', src: 'S-B52-WEB', quote: 'depth "113.0"' } },
      radius: { mm: 47.0, prov: { kind: 'sourced', src: 'S-B52-WEB', quote: 'width "94.0" (front diameter, read as the grille)' } },
    },
    power: 'none needed (dynamic)',
    mount: 'stand',
    examples: [
      { model: 'Shure Beta 52A', fact: 'Spec field: "Supercardioid"; description: "modified supercardioid". 94.0 × 162.0 × 113.0 mm product data. Max SPL 174 dB (1 kHz, 1% THD, 1 kΩ load).', src: 'S-B52-UG' },
    ],
    art: 'kickDynamic',
    blurb: 'A purpose-built kick dynamic with a large head and a supercardioid pattern. Needs no power. Keep it off the drumhead and the damping.',
  },
  kickDynCard: {
    id: 'kickDynCard',
    label: 'End-address dynamic, cardioid',
    short: 'DYN · CARD',
    transducer: 'dynamic',
    address: 'end',
    patterns: [{ id: 'cardioid', label: 'cardioid', prov: { kind: 'sourced', src: 'SN-902-SPEC', quote: 'Pick-up pattern cardioid' } }],
    body: {
      length: { mm: 128.5, prov: { kind: 'sourced', src: 'SN-902-SPEC', quote: 'Ø 60 x 128.5 mm' } },
      radius: { mm: 30, prov: { kind: 'sourced', src: 'SN-902-SPEC', quote: 'Ø 60' } },
    },
    power: 'none needed (dynamic)',
    mount: 'stand',
    examples: [
      { model: 'Sennheiser e 902', fact: '"Pick-up pattern cardioid"; Ø 60 × 128.5 mm; 440 g. No maximum SPL is printed.', src: 'SN-902-SPEC' },
      { model: 'AKG D112 MkII', fact: '"Polar pattern Cardioid"; length 115 mm, diameter 70 mm; max SPL "> 160 dB (calculated)" for 0.5 % THD.', src: 'AKG-CUT' },
    ],
    art: 'kickDynamic',
    blurb: 'A large end-address dynamic with a cardioid pattern, built for loud, low sources such as a kick drum or a bass cabinet. Needs no power. Models differ in tone, so you cannot simply swap one for another.',
  },
  boundaryHalf: {
    id: 'boundaryHalf',
    label: 'Boundary condenser (half-cardioid), on the pillow',
    short: 'BOUNDARY',
    transducer: 'condenser',
    address: 'boundary',
    patterns: [{ id: 'halfCardioid', label: 'half-cardioid (picks up only above the surface)', prov: { kind: 'sourced', src: 'S-B91-UG', quote: 'Half-cardioid (cardioid in hemisphere above mounting surface)' } }],
    body: {
      length: { mm: 139.1, prov: { kind: 'sourced', src: 'S-B91-UG', quote: '139,1 mm' } },
      radius: { mm: 10.15, prov: { kind: 'sourced', src: 'S-B91-UG', quote: '20,3 mm (height; half of it)' } },
      width: { mm: 95.11, prov: { kind: 'sourced', src: 'S-B91-UG', quote: '95,11 mm' } },
    },
    power: 'phantom power (11–52 V DC, 5.4 mA; best at 48 V)',
    mount: 'surface',
    surfacePartId: 'kick.pillow',
    examples: [
      { model: 'Shure Beta 91A', fact: '"Electret Condenser" boundary mic; 139.1 × 95.11 × 20.3 mm; contour switch "7 dB of attenuation centered at 400 Hz"; "Keep sound sources within a 60° range above this surface."', src: 'S-B91-UG' },
    ],
    art: 'boundary',
    blurb: 'A low plate made to rest INSIDE the drum on a pillow. Needs phantom power. Leave its grille uncovered.',
  },
  sdc: {
    id: 'sdc',
    label: 'High-SPL condenser (kick)',
    short: 'CONDENSER',
    transducer: 'condenser',
    address: 'end',
    patterns: [
      { id: 'unstated', label: 'open cardioid (not drawn)', prov: { kind: 'sourced', src: 'DPA-4055', quote: 'Directional pattern Open Cardioid' } },
      { id: 'cardioid', label: 'cardioid (textbook shape)', prov: generic },
      { id: 'omni', label: 'omni (textbook shape)', prov: generic },
    ],
    body: {
      length: { mm: 132, prov: { kind: 'sourced', src: 'DPA-4055', quote: 'Microphone length 132 mm' } },
      radius: { mm: 28.5, prov: { kind: 'sourced', src: 'DPA-4055', quote: 'Microphone diameter 57 mm' } },
    },
    power: 'phantom power (48 V)',
    mount: 'stand',
    examples: [
      { model: 'DPA 4055 (named in the DPA article the lesson cites)', fact: '"Open Cardioid"; Ø 57 × 132 mm; "P48 (Phantom Power)"; THD < 1% at "156dB SPL RMS".', src: 'DPA-4055' },
    ],
    art: 'sdc',
    blurb: 'A condenser made for very loud sources. Some engineers like its flatter response on kick. That is a choice of tone, not proof that condensers are better. Needs phantom power.',
  },
  // Added 2026-10-05 for the speaker-cabinet / Leslie module, tonbak and tabla
  // (speaker_leslie/, tonbak/, tabla/ SOURCES; the size facts are snare/SOURCES).
  instDynCard: {
    id: 'instDynCard',
    label: 'End-address instrument dynamic, cardioid',
    short: 'INST DYN',
    transducer: 'dynamic',
    address: 'end',
    patterns: [{ id: 'cardioid', label: 'cardioid', prov: { kind: 'sourced', src: 'S-SM57-UG', quote: 'Cardioid' } }],
    body: {
      length: { mm: 157, prov: { kind: 'sourced', src: 'S-SM57-UG', quote: 'p.6 drawing: "157 mm (6 3/16 in.)" overall length' } },
      radius: { mm: 16, prov: { kind: 'sourced', src: 'S-SM57-UG', quote: 'p.6 drawing: "32 mm (1 1/4 in.)" grille/front diameter' } },
    },
    power: 'none needed (dynamic)',
    mount: 'stand',
    examples: [{ model: 'Shure SM57', fact: '"Dynamic (moving coil)"; "Cardioid"; 157 mm long, 32 mm grille, 23 mm tail; no maximum SPL stated.', src: 'S-SM57-UG' }],
    art: 'instDynamic',
    blurb: 'A compact instrument dynamic with a cardioid pattern — a common first choice in front of a guitar speaker and on loud sources. Needs no power.',
  },
  sdcCard: {
    id: 'sdcCard',
    label: 'Small-diaphragm condenser (pencil)',
    short: 'SMALL COND',
    transducer: 'condenser',
    address: 'end',
    patterns: [
      { id: 'cardioid', label: 'cardioid', prov: generic },
      { id: 'omni', label: 'omni capsule (textbook shape)', prov: generic },
    ],
    body: {
      length: { mm: 104, prov: { kind: 'trial', src: 'AX-SCX1', note: 'one pencil condenser’s documented length ("104 mm / 4.1 in"), used for the generic type (room/kit GEOMETRY_PROPOSAL)' } },
      radius: { mm: 10.5, prov: { kind: 'unknown', needed: 'a pencil condenser’s body diameter: drawing default Ø 21 mm' }, placeholder: true },
    },
    power: 'phantom power (48 V)',
    mount: 'stand',
    examples: [{ model: 'Audix SCX1 (length); Shure KSM137 (the tabla account’s mic)', fact: 'pencil condensers: 104 mm long (SCX1); Ø drawn 21 mm (drawing default).', src: 'AX-SCX1' }],
    art: 'sdc',
    blurb: 'A slim small-diaphragm condenser, usually cardioid (some take an omni capsule): detailed, light, easy to place. Needs phantom power.',
  },
  // Lab 1's concert lessons (M06–M08): data/micTypesConcert.ts.
  ...CONCERT_MIC_TYPES,
};

/* ── Lab 1: the snare and the toms (snare/SOURCES.md, toms/SOURCES.md §b) ── */
const placeholder = (mm: number, needed: string) => ({ mm, prov: { kind: 'unknown', needed } as const, placeholder: true });

Object.assign(MIC_TYPES, {
  smallDynCard: {
    id: 'smallDynCard',
    label: 'End-address dynamic, small, cardioid',
    short: 'DYN · CARD',
    transducer: 'dynamic',
    address: 'end',
    patterns: [{ id: 'cardioid', label: 'cardioid', prov: { kind: 'sourced', src: 'S-SM57-UG', quote: 'Cardioid' } }],
    body: {
      length: { mm: 157, prov: { kind: 'sourced', src: 'S-SM57-UG', quote: '157 mm (6 3/16 in.) overall length (p.6 drawing)' } },
      radius: { mm: 16, prov: { kind: 'sourced', src: 'S-SM57-UG', quote: '32 mm (1 1/4 in.) front diameter (p.6 drawing)' } },
    },
    power: 'none needed (dynamic)',
    mount: 'stand',
    examples: [{ model: 'Shure SM57', fact: '"Dynamic (moving coil)"; "Cardioid"; 157 mm long, Ø 32 mm front, Ø 23 mm tail; 284 g; no maximum SPL is printed.', src: 'S-SM57-UG' }],
    art: 'smallDynamic',
    blurb: 'The common small instrument dynamic, on a stand. Needs no power. Its grille is not made to be struck: keep it clear of sticks and anything else that moves.',
  },
  tomDynSuper: {
    id: 'tomDynSuper',
    label: 'End-address dynamic, supercardioid',
    short: 'DYN · SUPER',
    transducer: 'dynamic',
    address: 'end',
    patterns: [{ id: 'supercardioid', label: 'supercardioid', prov: { kind: 'sourced', src: 'S-B56A-UG', quote: 'Supercardioid; greatest sound rejection at points 120° toward the rear' } }],
    // Its outline is not published: drawn as the small dynamic's silhouette
    // with a wider grille (toms/GEOMETRY_PROPOSAL.md §4, drawing default).
    body: { length: placeholder(157, 'supercardioid drum dynamic length (no drawing published)'), radius: placeholder(25, 'supercardioid drum dynamic grille (no drawing published)') },
    power: 'none needed (dynamic)',
    mount: 'stand',
    examples: [{ model: 'Shure Beta 56A', fact: '"Supercardioid"; null "120° toward the rear"; integrated locking stand adapter; 468 g; dimensions not published.', src: 'S-B56A-UG' }],
    art: 'smallDynamic',
    blurb: 'A drum dynamic with a supercardioid pattern and a built-in stand adapter. Needs no power. Its deepest rejection is off to each side of the rear, not straight behind.',
  },
  clipDynCard: {
    id: 'clipDynCard',
    label: 'Clip-on dynamic, cardioid, on a rim clamp',
    short: 'CLIP · CARD',
    transducer: 'dynamic',
    address: 'end',
    patterns: [{ id: 'cardioid', label: 'cardioid', prov: { kind: 'sourced', src: 'SN-904-2019', quote: 'Pick-up pattern cardioid' } }],
    body: {
      length: { mm: 63, prov: { kind: 'sourced', src: 'SN-904-2019', quote: 'Ø 41 mm, length 63 mm' } },
      radius: { mm: 20.5, prov: { kind: 'sourced', src: 'SN-904-2019', quote: 'Ø 41 mm' } },
    },
    power: 'none needed (dynamic)',
    mount: 'clip',
    clip: { reach: placeholder(120, 'the rim clamp’s reach from the hoop to the mic') },
    examples: [{ model: 'Sennheiser e 904', fact: '"cardioid"; Ø 41 × 63 mm; 125 g; delivered with its MZH 604 rim clamp (clamp size not published).', src: 'SN-904-2019' }],
    art: 'clipDynamic',
    blurb: 'A compact dynamic that rides a clamp on the drum’s hoop. Needs no power. It sits low and needs no floor stand. Check that the clamp suits the hoop and that the player agrees.',
  },
  rimCondenser: {
    id: 'rimCondenser',
    label: 'Condenser on a gooseneck, rim-mounted, cardioid',
    short: 'COND · RIM',
    transducer: 'condenser',
    address: 'end',
    patterns: [{ id: 'cardioid', label: 'cardioid', prov: { kind: 'sourced', src: 'EW-DM20', quote: 'Polar Pattern Cardioid' } }],
    // The head is the body that collides; the gooseneck (sourced) is the
    // reach back to the rim mount.
    body: { length: placeholder(40, 'the condenser head’s length on its gooseneck'), radius: { mm: 11, prov: { kind: 'sourced', src: 'EW-DM20', quote: 'Dimensions L x D 11.12 x .860 inches (282.44mm x 22mm)' } } },
    power: 'phantom power (24–48 V)',
    mount: 'clip',
    clip: { reach: { mm: 160, prov: { kind: 'trial', src: 'EW-DM20', note: 'the 120.65 mm gooseneck plus a drawing default for the rim mount' } } },
    examples: [{ model: 'Earthworks DM20 on RM1', fact: '"Cardioid"; 282.44 × 22 mm; gooseneck 120.65 × 9.53 mm; "Peak Acoustic Input 150dB SPL"; "24-48V Phantom"; RM1 rim mount, top or bottom of a tom or snare.', src: 'EW-DM20' }],
    art: 'gooseneck',
    blurb: 'A slim condenser on a short gooseneck that clamps to the hoop. Needs phantom power. Keep its head angled toward the drumhead, not lying flat against it.',
  },
} satisfies Record<string, MicType>);

/* ── Lab 4: the plucked strings (data/micTypesStrings.ts) ── */
Object.assign(MIC_TYPES, STRINGS_MIC_TYPES);
/* ── Lab 4: the bowed strings (violin/SOURCES.md, viola, cello, upright bass).
 * Their stand condenser is the shared `sdcCard` (the same type; was `strSdc`). ── */
Object.assign(MIC_TYPES, {
  strMini: {
    id: 'strMini',
    label: 'Miniature condenser on a clip or holder, supercardioid',
    short: 'MINI CLIP',
    transducer: 'condenser',
    address: 'end',
    patterns: [
      { id: 'supercardioid', label: 'supercardioid', prov: { kind: 'sourced', src: 'DPA-VLA', quote: 'a supercardioid 4099 miniature (lesson L33; DPA mounting guide)' } },
      { id: 'omni', label: 'omni capsule (textbook shape)', prov: generic },
    ],
    body: { length: placeholder(32, 'a miniature capsule’s length on its gooseneck'), radius: placeholder(4.5, 'a miniature capsule’s radius') },
    power: 'phantom power through its adapter',
    mount: 'clip',
    clip: { reach: placeholder(170, 'the gooseneck’s reach from the clip or holder to the capsule') },
    examples: [
      { model: 'DPA 4099 with VC4099 / C-CLIP / BC4099, MHS6005; Neumann MCM with MC 1–4', fact: 'VC4099 fits bodies 35–55 mm deep; C-CLIP on the C and A strings below the bridge; BC4099 on the E and G strings; MHS6005 grips two strings between tailpiece and bridge; MC 2 for strings 0.6–2.3 mm', src: 'DPA-MOUNT' },
    ],
    art: 'gooseneck',
    blurb: 'A tiny condenser on a short gooseneck, held by a clip made for this instrument — on the ribs or on two strings behind the bridge. It moves with the player. Needs phantom power through its adapter.',
  },
} satisfies Record<string, MicType>);

/* ── Lab 4: keyboards and harp (harp/SOURCES.md; the miniature's size is a
 *  drawing default — no source read gives one). ── */
Object.assign(MIC_TYPES, {
  miniOmni: {
    id: 'miniOmni',
    label: 'Miniature omni condenser, on an approved holder',
    short: 'MINI · OMNI',
    transducer: 'condenser',
    address: 'end',
    patterns: [{ id: 'omni', label: 'omni', prov: { kind: 'sourced', src: 'DPA-HARP', quote: 'an omnidirectional miniature (concealed within one of the harp’s sound holes)' } }],
    // A capsule a few millimetres across on a short flexible holder: both
    // sizes are drawing defaults (lessons/c10Harp unknowns).
    body: { length: placeholder(60, 'a miniature mic and its short holder: overall length'), radius: placeholder(3.5, 'a miniature capsule’s diameter') },
    power: 'phantom power, often through an adapter (follow its manual)',
    mount: 'clip',
    clip: { reach: placeholder(110, 'the holder’s reach from the opening’s edge to the capsule') },
    examples: [{ model: 'DPA 4060 class (named in the DPA harp article)', fact: 'an omnidirectional miniature placed at a harp sound hole; sizes not read — drawn as a drawing default.', src: 'DPA-HARP' }],
    art: 'gooseneck',
    blurb: 'A tiny omni condenser on a small holder: it can sit at an opening without touching the finish. Needs phantom power (often through an adapter). Use it only with the owner’s agreement.',
  },
} satisfies Record<string, MicType>);

export function micType(id: string): MicType {
  return MIC_TYPES[id] ?? MIC_TYPES.kickDynCard;
}

/* Lab 1 hand drums (M04a–c, M05): their mic types sit beside the kick’s.
 * Registered here, after the table, so other lessons’ additions merge cleanly. */
import { HAND_DRUM_MIC_TYPES } from '../lessons/shared/handdrums/handMics.ts';
Object.assign(MIC_TYPES, HAND_DRUM_MIC_TYPES);

/* Lab 2 mallet keyboards (I07–I10): their mic types, appended. */
import { MALLET_MIC_TYPES } from '../lessons/shared/mallets/malletMics.ts';
Object.assign(MIC_TYPES, MALLET_MIC_TYPES);
/* Lab 2 cymbals (I01a–e): the stand-clip condenser. Appended so other lessons merge cleanly. */
import { CYMBAL_MIC_TYPES } from '../lessons/shared/cymbals/cymbalMics.ts';
Object.assign(MIC_TYPES, CYMBAL_MIC_TYPES);
/* Lab 2 small percussion (I02 cajón): the padded port clamp. */
import { SMALL_PERC_MIC_TYPES } from '../lessons/shared/smallperc/micTypes.ts';
Object.assign(MIC_TYPES, SMALL_PERC_MIC_TYPES);
/* Lab 3 (winds): the brass bell clip. Appended so other lessons merge cleanly. */
import { BRASS_MIC_TYPES } from '../lessons/shared/brass/brassMics.ts';
Object.assign(MIC_TYPES, BRASS_MIC_TYPES);
/* Lab 3 low / coiled brass (A03 horn, A04a tuba, A04b euphonium): ribbon and large condenser. */
import { LOW_BRASS_MIC_TYPES } from '../lessons/shared/lowbrass/lowBrassMics.ts';
Object.assign(MIC_TYPES, LOW_BRASS_MIC_TYPES);
/* Lab 3 saxophones (A05a–d): the supercardioid dynamic and the bell clip. Appended so other lessons merge cleanly. */
import { SAX_MIC_TYPES } from '../lessons/shared/sax/saxMics.ts';
Object.assign(MIC_TYPES, SAX_MIC_TYPES);
/* Lab 3 free reeds (A10 harmonica, A11 accordion): the harp mic and the mini gooseneck. Appended so other lessons merge cleanly. */
import { FREE_REED_MIC_TYPES } from '../lessons/shared/freereed/freeReedMics.ts';
Object.assign(MIC_TYPES, FREE_REED_MIC_TYPES);
/* Lab 3 woodwinds (A06–A09b): the clip and headset miniatures. Appended so other lessons merge cleanly. */
import { WIND_MIC_TYPES } from '../lessons/shared/woodwinds/windMics.ts';
Object.assign(MIC_TYPES, WIND_MIC_TYPES);
/* Lab 5 (ensembles and voice): the voice family's mics — the handheld vocal dynamics, the screened studio condenser, the headset. Appended so other lessons merge cleanly. */
import { VOICE_MIC_TYPES } from '../lessons/shared/voice/voiceMics.ts';
Object.assign(MIC_TYPES, VOICE_MIC_TYPES);
/* Lab 5 (ensembles): the main-array and support condensers (omni, cardioid, figure-8). Appended so other lessons merge cleanly. */
import { ENSEMBLE_MIC_TYPES } from '../lessons/shared/ensemble/ensembleMics.ts';
Object.assign(MIC_TYPES, ENSEMBLE_MIC_TYPES);
/* Lab 5, group 2 — voice II, groups (E02, E04, E05, E06): the shared large-diaphragm condenser. Appended so other lessons merge cleanly. */
import { GROUP_VOICE_MIC_TYPES } from '../lessons/shared/ensemble/groupVoiceMics.ts';
Object.assign(MIC_TYPES, GROUP_VOICE_MIC_TYPES);
/* Lab 6 group 1 — the Foley mics (short shotgun on a stand or a pole, small supercardioid, the room condenser, the hydrophone and contact cards). Appended so other lessons merge cleanly. */
import { FOLEY_MIC_TYPES } from '../lessons/shared/fieldmics/fieldMics.ts';
Object.assign(MIC_TYPES, FOLEY_MIC_TYPES);
/* Lab 6 (field), group 6 — location and spatial (F09, F10): the boom, body, plant and camera mics, the binaural head, the Ambisonic mic and the Double M/S cluster. Appended so other lessons merge cleanly. */
import { F09_CAPSULE_MIC_TYPES, FIELD_MIC_TYPES } from '../lessons/shared/field/fieldMics.ts';
Object.assign(MIC_TYPES, FIELD_MIC_TYPES);
/* Owner 2026-10-08 (L6A): F09's shotguns read to their capsule (the same mics with the tube ahead). */
Object.assign(MIC_TYPES, F09_CAPSULE_MIC_TYPES);
/* Lab 6 (field), group 2 — perspective & field: F06, F08, F07, F05 — the parabolic dish. Appended so other lessons merge cleanly. */
import { FIELD2_MIC_TYPES } from '../lessons/shared/field/dishMics.ts';
Object.assign(MIC_TYPES, FIELD2_MIC_TYPES);
/* Lab 6 group 4 — measurement core (F11–F16): the measurement mics and the sound level meter. Appended so other lessons merge cleanly. */
import { MEASURE_MIC_TYPES } from '../lessons/shared/measure/measureMics.ts';
Object.assign(MIC_TYPES, MEASURE_MIC_TYPES);
/* Lab 7 (broadcast), group 1 — desk and studio voice (B01, B07, B06): the broadcast dynamics, the arm condenser, the goosenecks and the table boundary; groups 2 and 3 add theirs to the same table (shared/broadcast/broadcastMics.ts). Appended so other lessons merge cleanly. */
import { BROADCAST_MIC_TYPES } from '../lessons/shared/broadcast/broadcastMics.ts';
Object.assign(MIC_TYPES, BROADCAST_MIC_TYPES);
/* Lab 7b group 1 — speech in sport (B09, B10, B11): the commentary headset booms, the lip ribbon and the flagged interview handhelds (shared/broadcast/sportMics.ts). Appended so other lessons merge cleanly. */
import { SPORT_SPEECH_MIC_TYPES } from '../lessons/shared/broadcast/sportMics.ts';
Object.assign(MIC_TYPES, SPORT_SPEECH_MIC_TYPES);
/* Lab 7 part 2, group 2 — action pickup on fields and courts (B12–B14): the parabolic dish (lessons/shared/sports). Appended so other lessons merge cleanly. */
import { SPORTS_MIC_TYPES } from '../lessons/shared/sports/sportsMics.ts';
Object.assign(MIC_TYPES, SPORTS_MIC_TYPES);
