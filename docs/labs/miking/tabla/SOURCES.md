# M13 Tabla: SOURCES (technical reference)

Lesson: `source_text/Tabla-Miking-Lesson.txt`. Rules: `snare/SOURCES.md`. Checked 2026-10-04.

## Source keys

| Key | Source | URL | Status |
|---|---|---|---|
| MET-TABLA | The Met, "Tabla and Bhaya", Indian, late 20th century, accession 1986.467.79a, b (lesson [1]) | https://www.metmuseum.org/art/collection/search/504453 (page 429; read via API objects/504453) | API 200 |
| MET-ESSAY | Allen Roda, "Musical Instruments of the Indian Subcontinent", The Met, March 2009 (lesson [2]) | https://www.metmuseum.org/essays/musical-instruments-of-the-indian-subcontinent | 429 rate-limited today (not re-read) |
| S-DUVEL | Shure, "Miking World Instruments with Alexander Duvel", June 15, 2015 (lesson [4], pt-BR URL; en-EU twin read) | https://www.shure.com/pt-BR/insights/miking-world-instruments-with-alexander-duvel | 200 |
| RH-AUDIX | RecordingHacks / Down Beat, Audix D-series review (lesson [5]) | https://recordinghacks.com/reviews/audix-d-series-drum-microphones-impressive-isolation/ | 200 (content not re-read) |
| ARXIV | Patranabis et al., arXiv 1510.04880 (lesson [3]) | https://arxiv.org/pdf/1510.04880 | 200 (content not re-read) |
| AX-D4 | Audix D4 sheet | see `toms/SOURCES.md` | 200 |

## Facts and verification

| Fact / claim | Value / verdict | Source's exact words | Confidence |
|---|---|---|---|
| Sizes (Met pair) | tabla 12 1/4 × 8 × 8 in (31.1 × 20.3 × 20.3 cm); bhaya 13 1/2 × 10 1/8 × 10 1/8 in (34.3 × 25.7 × 25.7 cm) | "Tabla: 12 1/4 × 8 × 8 in. (31.1 × 20.3 × 20.3 cm) Bhaya: 13 1/2 × 10 1/8 × 10 1/8 in. (34.3 × 25.7 × 25.7 cm)"; medium "Hide, wood, chromed copper"; classification "Membranophone-single-headed / kettle drum" | High (overall object extents; head diameters themselves UNKNOWN) |
| L21: KSM137s "3–4 inches from the drumheads, angled to improve separation" | **CONFIRMED (wording slightly different)** | "Two KSM137s, positioned 3–4" from the drumhead, angled for isolation between the mics." 76.2–101.6 mm (conv.); the lesson's "7.6–10.2 cm" is correct. | High |
| Audix D1 / D4 on tabla | D4 CONFIRMED as a maker product (AX-D4); D1 claim not re-read | — | Medium |
| Trials A–D (30–50 cm; 15–25 cm; XY 50–80 cm; room 1–2 m) | **Instructor trials** (lesson says so) | — | — |
| Syahi positions (central on dayan, off-centre on bayan) | from the lesson; Met essay not re-read today (429) | — | Medium |
| Support rings, seating, which drum on which side | **UNKNOWN** | — | — |

## Simplifications register (the build, 2026-10-05)

| Item | Drawn as | Status |
|---|---|---|
| Heights and widths | the Met pair's largest extents (MET-TABLA) | sourced |
| Head diameters 145 / 230 mm; patch radii 0.45 / 0.36 of the head; bayan patch offset 0.28 of the radius on the far side, about one o’clock as the player sees it (D98, matches TablaHeads.tsx) | drawing defaults (placeholders) | OWNER check |
| Seating on the floor, right-handed layout, rings 60 mm, tilts 15° / 10°, drum places ±150 / −170 mm | drawing defaults (placeholders) | OWNER check on the phone |
| The dayan's clear pitch from the patch's loading | general knowledge (the classic tabla-overtone result), not re-read; no ideal-membrane shapes are drawn | physics note |
| Hands / body / legs keep-outs | illustrative boxes | OWNER check |
| Wedge (1400, 0, 0), side fill (200, 0, 1500) | typical layout, illustrative | — |
