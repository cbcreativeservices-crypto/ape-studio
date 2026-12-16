/**
 * production/packet — the Production Packet, and the Delivery Package.
 *
 * This is the payoff. Everything the user decided becomes a document they could
 * actually hand to a crew, with the gaps and the accepted conditions printed
 * rather than hidden. A plan that looks complete but is not is worse than an
 * obviously unfinished one, so the packet states its own readiness on page one.
 *
 * Two halves, kept apart on purpose:
 *   • buildPacketHtml() is PURE — no native modules, no React. It is what the
 *     tests exercise and what the on-screen preview renders.
 *   • exportPacketPdf() is the native path, behind the same honesty gate as
 *     certificatePdf: expo-print and expo-sharing are reached through
 *     optionalModule, and isPdfAvailable() lets a screen offer the control
 *     honestly instead of presenting a button that cannot work.
 */
import { optionalModule } from '../tools/capture/optionalModule';
import type { ProductionProject } from './types';
import { VERDICT_LABEL, valueKey } from './types';
import type { ColumnDef, NoticeDef, ResolvedStage, ResolvedField } from './schema';
import { STATUS_OPTIONS } from './schema';
import type { ReadinessReport } from './readiness';
import { STAGE_WORD } from './readiness';
import { localDay } from '../../lib/localDate';

type PrintLib = {
  printToFileAsync: (opts: { html: string; width?: number; height?: number; base64?: false }) => Promise<{ uri: string }>;
};
type SharingLib = {
  isAvailableAsync: () => Promise<boolean>;
  shareAsync: (url: string, opts?: { mimeType?: string; dialogTitle?: string; UTI?: string }) => Promise<void>;
};

let printCached: PrintLib | null | undefined;
let shareCached: SharingLib | null | undefined;
const printLib = (): PrintLib | null => {
  if (printCached === undefined) printCached = optionalModule<PrintLib>('expo-print');
  return printCached;
};
const shareLib = (): SharingLib | null => {
  if (shareCached === undefined) shareCached = optionalModule<SharingLib>('expo-sharing');
  return shareCached;
};

/** True when this build can actually produce and share a PDF. */
export function isPdfAvailable(): boolean {
  return printLib() != null && shareLib() != null;
}

/** US Letter portrait in PostScript points — expo-print's unit. */
const PAGE_W = 612;
const PAGE_H = 792;

// ── rendering helpers ────────────────────────────────────────────────────────

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Render one answer as the document should read it, never as raw JSON. */
/** A table cell in the words the learner tapped: a choice column prints its
 *  option's label, a multi-choice column (stored comma-separated) each
 *  label; free text prints as typed (text review D98 13-28). */
export function tableCellText(c: ColumnDef, raw: unknown): string {
  const text = String(raw ?? '');
  const label = (v: string) => c.options?.find((o) => o.value === v)?.label ?? v;
  return c.kind === 'multiChoice' ? text.split(/[,;|]/).map((v) => label(v.trim())).filter(Boolean).join(', ') : label(text);
}

export function renderValue(field: ResolvedField, raw: unknown): string {
  if (raw === undefined || raw === null || raw === '') return '';
  if (field.kind === 'multiChoice' && Array.isArray(raw)) {
    const labels = raw.map((v) => field.options?.find((o) => o.value === v)?.label ?? String(v));
    return labels.join(', ');
  }
  if (field.kind === 'choice') {
    return field.options?.find((o) => o.value === raw)?.label ?? String(raw);
  }
  if (field.kind === 'table' && Array.isArray(raw)) {
    const rows = raw as Record<string, unknown>[];
    if (!rows.length) return '';
    const cols = field.columns ?? [];
    const head = cols.map((c) => `<th>${escapeHtml(c.label)}</th>`).join('');
    const body = rows
      .map((r) => `<tr>${cols.map((c) => `<td>${escapeHtml(tableCellText(c, r[c.columnId]))}</td>`).join('')}</tr>`)
      .join('');
    return `<table class="grid"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
  }
  if (field.kind === 'number' && field.unit) return `${String(raw)} ${field.unit}`;
  if (field.kind === 'status') {
    const s = String(raw);
    return (STATUS_OPTIONS as readonly string[]).includes(s) ? s : s;
  }
  return String(raw);
}

/** Document-control block — every page of a real production document has one. */
export type DocControl = {
  projectName: string;
  revision: number;
  revisionDate: string;
  author: string;
  approvalStatus: string;
  distribution?: string;
  confidential?: boolean;
};

export function docControl(project: ProductionProject, report: ReadinessReport): DocControl {
  return {
    projectName: project.name,
    revision: project.revision,
    // LOCAL, not UTC (2026-09-18). `toISOString` converts first, so an evening
    // in the Americas stamped this revision block with TOMORROW'S date — on a
    // document handed to a paying client, whose revision history would then
    // read out of order against their own records.
    revisionDate: localDay(project.updatedAt),
    // Post-Production has no `define` stage — its lead is the brief's
    // supervisor — and a cleared lead ('') is not an author (2026-09-30).
    author: (() => {
      const lead = project.values[project.lab === 'postprod' ? valueKey('brief', 'supervisor') : valueKey('define', 'project_lead')];
      return typeof lead === 'string' && lead.trim() ? lead.trim() : 'Unattributed';
    })(),
    approvalStatus: VERDICT_LABEL[project.lab][report.verdict],
  };
}

const CSS = `
  @page { margin: 42pt 46pt; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, "Helvetica Neue", Arial, sans-serif; color: #15181d; font-size: 11pt; line-height: 1.45; }
  h1 { font-size: 19pt; margin: 0 0 2pt; letter-spacing: .2pt; }
  h2 { font-size: 13pt; margin: 20pt 0 6pt; padding-bottom: 3pt; border-bottom: 1px solid #c8ccd4; }
  h3 { font-size: 11pt; margin: 12pt 0 4pt; color: #3b424e; }
  .sub { color: #5a626f; margin: 0 0 14pt; }
  .ctl { width: 100%; border-collapse: collapse; margin: 0 0 16pt; font-size: 9pt; color: #3b424e; }
  .ctl td { border: 1px solid #c8ccd4; padding: 4pt 6pt; }
  .ctl .k { background: #f2f4f7; width: 88pt; font-weight: 600; }
  .verdict { padding: 9pt 11pt; border-radius: 4pt; margin: 0 0 14pt; font-weight: 600; }
  .v-ready { background: #e8f5ec; border: 1px solid #7bbf95; }
  .v-cond  { background: #fdf4e3; border: 1px solid #d9ae5a; }
  .v-not   { background: #fdeceb; border: 1px solid #d98080; }
  .f { margin: 0 0 9pt; }
  .f .lab { font-weight: 600; }
  .f .val { white-space: pre-wrap; }
  .f .empty { color: #8a919d; font-style: italic; }
  .na { color: #5a626f; font-style: italic; }
  table.grid { border-collapse: collapse; width: 100%; margin-top: 4pt; font-size: 9.5pt; }
  table.grid th, table.grid td { border: 1px solid #c8ccd4; padding: 3pt 5pt; text-align: left; }
  table.grid th { background: #f2f4f7; }
  .notice { border-left: 3px solid #6b7382; background: #f5f6f8; padding: 6pt 9pt; margin: 8pt 0; font-size: 9.5pt; }
  .notice.qualified { border-left-color: #b4452f; }
  .issues { margin: 0 0 4pt; padding: 0; list-style: none; }
  .issues li { border-left: 3px solid #d9ae5a; padding: 5pt 9pt; margin: 0 0 6pt; background: #fbfbfc; }
  .issues li.blocker { border-left-color: #c0392b; }
  .issues .t { font-weight: 600; }
  .issues .d { color: #3b424e; font-size: 10pt; }
  .cond { border-left: 3px solid #6b7382; background: #f5f6f8; padding: 6pt 9pt; margin: 0 0 6pt; font-size: 10pt; }
  .foot { margin-top: 22pt; padding-top: 7pt; border-top: 1px solid #c8ccd4; color: #6b7382; font-size: 8.5pt; }
`;

/** The document-control rows, in print order. */
function controlRows(d: DocControl): [string, string][] {
  const rows: [string, string][] = [
    ['Project', d.projectName],
    // 0 is a packet never exported; each export prints the next number.
    ['Revision', d.revision > 0 ? `${d.revision}` : '0 — not exported yet'],
    ['Revision date', d.revisionDate],
    ['Prepared by', d.author],
    ['Status', d.approvalStatus],
  ];
  if (d.distribution) rows.push(['Distribution', d.distribution]);
  return rows;
}

function controlTable(rows: [string, string][]): string {
  return `<table class="ctl">${rows
    .map(([k, v]) => `<tr><td class="k">${escapeHtml(k)}</td><td>${escapeHtml(v)}</td></tr>`)
    .join('')}</table>`;
}

export type PacketInput = {
  project: ProductionProject;
  stages: ResolvedStage[];
  report: ReadinessReport;
  /** Title on the cover. Defaults per lab. */
  title?: string;
};

// ── the packet as DATA (2026-10-04, design review #5) ────────────────────────
//
// The packet now has a screen. Rendering the HTML in a WebView would not work
// in the browser preview the owner iterates in, and drawing the screen from a
// second description of the document would let the screen and the PDF drift.
// So the document is built ONCE, here, as plain data — every heading, every
// answer, every gap — and both the HTML (for the PDF) and the screen are
// renderings of that one model. What the learner reads is what they print.

/** How one answer reads in the packet. */
export type PacketBody =
  | { kind: 'value'; text: string }
  | { kind: 'table'; columns: string[]; rows: string[][] }
  | { kind: 'na'; reason: string }
  | { kind: 'empty'; required: boolean };

export type PacketField = { label: string; body: PacketBody };
export type PacketNotice = { kind: NoticeDef['kind']; text: string };
export type PacketIssue = { title: string; detail: string };
export type PacketSection = { title: string; notices: PacketNotice[]; fields: PacketField[] };
export type PacketStage = {
  stageId: string;
  num: number;
  title: string;
  /** "Under way — 3 required decisions made" (the stage list's own words), or null when unread. */
  status: string | null;
  notices: PacketNotice[];
  sections: PacketSection[];
  /** Attention and info findings (blockers print at the top). */
  issues: PacketIssue[];
};
export type PacketModel = {
  title: string;
  projectName: string;
  control: [string, string][];
  verdict: ReadinessReport['verdict'];
  /** "Not Ready for Production — 12 required decisions made" */
  verdictLine: string;
  blockers: PacketIssue[];
  accepted: { title: string; acceptedBy: string; reason: string }[];
  stages: PacketStage[];
  foot: string;
};

/** "1 required decision made" / "3 required decisions made" — the plural
 *  follows the number (novice audit G4, 2026-11-14: "1 required decisions"). */
export function decisionsMadeText(n: number): string {
  return `${n} required decision${n === 1 ? '' : 's'} made`;
}

/** The words an empty answer prints. */
export function emptyText(required: boolean): string {
  return required ? 'Not decided — required' : 'Not decided';
}

function packetBody(field: ResolvedField, raw: unknown, na: string | undefined): PacketBody {
  if (na && na.trim()) return { kind: 'na', reason: na };
  if (field.kind === 'table' && Array.isArray(raw) && raw.length) {
    const cols = field.columns ?? [];
    return {
      kind: 'table',
      columns: cols.map((c) => c.label),
      rows: (raw as Record<string, unknown>[]).map((r) => cols.map((c) => tableCellText(c, r?.[c.columnId]))),
    };
  }
  const text = renderValue(field, raw);
  return text === '' ? { kind: 'empty', required: field.required } : { kind: 'value', text };
}

/** The whole packet as data. Pure — tested directly, and drawn by the screen. */
export function buildPacketModel(input: PacketInput): PacketModel {
  const { project, stages, report } = input;
  const title = input.title ?? (project.lab === 'preprod' ? 'Production Packet' : 'Delivery Package');
  const d = docControl(project, report);
  return {
    title,
    projectName: project.name,
    control: controlRows(d),
    verdict: report.verdict,
    verdictLine:
      `${VERDICT_LABEL[project.lab][report.verdict]} — ` +
      decisionsMadeText(report.answeredRequired),
    blockers: report.blockers.map((b) => ({ title: b.title, detail: b.detail })),
    accepted: report.acceptedBlockers.map((b) => ({
      title: b.title,
      acceptedBy: b.accepted!.acceptedBy,
      reason: b.accepted!.reason,
    })),
    stages: stages.map((stage) => {
      const sr = report.stages.find((s) => s.stageId === stage.stageId);
      return {
        stageId: stage.stageId,
        num: stage.num,
        title: stage.title,
        status: sr
          ? `${STAGE_WORD[sr.state]} — ${decisionsMadeText(sr.answeredRequired)}`
          : null,
        notices: stage.notices.map((n) => ({ kind: n.kind, text: n.text })),
        sections: stage.sections.map((section) => ({
          title: section.title,
          notices: section.notices.map((n) => ({ kind: n.kind, text: n.text })),
          fields: section.fields.map((field) => {
            const key = valueKey(stage.stageId, field.fieldId);
            return { label: field.label, body: packetBody(field, project.values[key], project.na[key]) };
          }),
        })),
        issues: (sr?.findings ?? [])
          .filter((f) => f.severity !== 'blocker')
          .map((f) => ({ title: f.title, detail: f.detail })),
      };
    }),
    foot:
      `${project.name} — revision ${d.revision}, ${d.revisionDate}. ` +
      'Prepared with the Pro Audio Training Academy production lab. This document records production decisions; ' +
      'it is not legal advice, and rigging, electrical distribution and similar work must be approved by ' +
      'qualified personnel.',
  };
}

function bodyHtml(b: PacketBody): string {
  switch (b.kind) {
    case 'na':
      return `<span class="na">Not applicable — ${escapeHtml(b.reason)}</span>`;
    case 'empty':
      return `<span class="empty">${emptyText(b.required)}</span>`;
    case 'table': {
      const head = b.columns.map((c) => `<th>${escapeHtml(c)}</th>`).join('');
      const body = b.rows.map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('');
      return `<table class="grid"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
    }
    default:
      return `<span class="val">${escapeHtml(b.text)}</span>`;
  }
}

/**
 * The whole packet as one offline HTML document — the PDF's source.
 *
 * Pure: no native modules, no network, no React. It renders `buildPacketModel`,
 * which is also what the Packet screen draws, so what the user reads is what
 * they print.
 */
export function buildPacketHtml(input: PacketInput): string {
  const m = buildPacketModel(input);
  const verdictClass = m.verdict === 'ready' ? 'v-ready' : m.verdict === 'ready_with_conditions' ? 'v-cond' : 'v-not';

  const parts: string[] = [];
  parts.push(`<h1>${escapeHtml(m.title)}</h1>`);
  parts.push(`<p class="sub">${escapeHtml(m.projectName)}</p>`);
  parts.push(controlTable(m.control));

  // Readiness first. A packet that hides its own gaps is the thing this lab
  // exists to prevent, so the verdict is page one, above the content.
  parts.push(`<div class="verdict ${verdictClass}">${escapeHtml(m.verdictLine)}</div>`);

  if (m.blockers.length) {
    parts.push('<h2>Must be resolved before proceeding</h2>');
    parts.push(
      `<ul class="issues">${m.blockers
        .map(
          (b) =>
            `<li class="blocker"><div class="t">${escapeHtml(b.title)}</div><div class="d">${escapeHtml(b.detail)}</div></li>`,
        )
        .join('')}</ul>`,
    );
  }

  if (m.accepted.length) {
    parts.push('<h2>Accepted conditions</h2>');
    parts.push(
      m.accepted
        .map(
          (a) =>
            `<div class="cond"><strong>${escapeHtml(a.title)}</strong><br/>Accepted by ${escapeHtml(
              a.acceptedBy,
            )} — ${escapeHtml(a.reason)}</div>`,
        )
        .join(''),
    );
  }

  for (const stage of m.stages) {
    parts.push(`<h2>${stage.num}. ${escapeHtml(stage.title)}</h2>`);
    if (stage.status !== null) parts.push(`<p class="sub">${escapeHtml(stage.status)}</p>`);
    for (const n of stage.notices) {
      parts.push(`<div class="notice ${n.kind}">${escapeHtml(n.text)}</div>`);
    }
    for (const section of stage.sections) {
      parts.push(`<h3>${escapeHtml(section.title)}</h3>`);
      for (const n of section.notices) {
        parts.push(`<div class="notice ${n.kind}">${escapeHtml(n.text)}</div>`);
      }
      for (const f of section.fields) {
        parts.push(`<div class="f"><span class="lab">${escapeHtml(f.label)}:</span> ${bodyHtml(f.body)}</div>`);
      }
    }
    if (stage.issues.length) {
      parts.push(
        `<ul class="issues">${stage.issues
          .map((f) => `<li><div class="t">${escapeHtml(f.title)}</div><div class="d">${escapeHtml(f.detail)}</div></li>`)
          .join('')}</ul>`,
      );
    }
  }

  parts.push(`<div class="foot">${escapeHtml(m.foot)}</div>`);

  return `<!doctype html><html><head><meta charset="utf-8"/><title>${escapeHtml(
    m.title,
  )}</title><style>${CSS}</style></head><body>${parts.join('\n')}</body></html>`;
}

/**
 * The project as the NEXT export prints it (2026-10-04, owner ruling 3): one
 * revision higher, dated today. Nothing is stored here — the screen records
 * the number with `projectStore().recordExport` only after the export
 * succeeded, and shows it only from that write's result, so a revision is
 * never claimed that was not both shared and saved.
 */
export function nextRevision(project: ProductionProject, now: number = Date.now()): ProductionProject {
  return { ...project, revision: project.revision + 1, updatedAt: now };
}

export type PacketResult =
  | { ok: true; uri: string }
  | { ok: false; reason: 'needs_build' | 'no_share_target' | 'failed' };

/**
 * Render the packet to PDF and open the share sheet. Never throws.
 *
 * Returns a typed reason instead of a boolean so a screen can say "needs the
 * next app build" honestly rather than failing silently.
 */
export async function exportPacketPdf(
  input: PacketInput,
  // The screen passes lib/shareSheet's openSystemSheet (toddler P2
  // 2026-12-02): our own share sheet is not leaving the app, so it must not
  // trip the leave-the-app mute. Injected because this file stays
  // React-Native-free for the node tests.
  openSheet: <T>(open: () => Promise<T>) => Promise<T> = (open) => open(),
): Promise<PacketResult> {
  const print = printLib();
  const share = shareLib();
  if (!print || !share) return { ok: false, reason: 'needs_build' };
  try {
    const html = buildPacketHtml(input);
    const { uri } = await print.printToFileAsync({ html, width: PAGE_W, height: PAGE_H });
    if (!uri) return { ok: false, reason: 'failed' };
    if (!(await share.isAvailableAsync())) return { ok: false, reason: 'no_share_target' };
    await openSheet(() =>
      share.shareAsync(uri.startsWith('file://') ? uri : `file://${uri}`, {
        mimeType: 'application/pdf',
        dialogTitle: input.title ?? 'Production Packet',
        UTI: 'com.adobe.pdf',
      }),
    );
    return { ok: true, uri };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}
