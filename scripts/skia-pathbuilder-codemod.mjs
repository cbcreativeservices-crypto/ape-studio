#!/usr/bin/env node
// Skia path-building codemod (2026-12-09, [MD:D91]).
//
// @shopify/react-native-skia 2.6.2 deprecates the MUTATING SkPath methods
// (moveTo / lineTo / addRect / addCircle / close / …) and points to
// Skia.PathBuilder.Make() … .build(). This script rewrites ONLY the plain,
// provably-straight cases:
//
//   const p = Skia.Path.Make();          const p = Skia.PathBuilder.Make();
//   p.moveTo(…); p.lineTo(…);      →     p.moveTo(…); p.lineTo(…);
//   return p;                            return p.build();
//
// A path that is used (drawn, returned, passed on) BEFORE its last building
// call, built inside a closure that may run later, reassigned, reset, stored on
// an object, or whose building call's return value is used, is NOT touched:
// it is reported as HOLD. Each file keeps its own line endings: the text is
// edited in place by offsets, never split and re-joined.
//
// Native parity notes (cpp/api/JsiSkPath.h vs JsiSkPathBuilder.h, 2.6.2):
//   - SkPath.addOval defaults startIndex to 1; the builder defaults it to 0.
//     addOval calls get an explicit `false, 1` / `, 1` so the start point (and
//     so any trim/dash) is unchanged.
//   - SkPath.addCircle ignores a 4th (isCCW) argument; the builder honours it.
//     A 4-argument addCircle is HOLD.
//
// Use:  node scripts/skia-pathbuilder-codemod.mjs [--dry] <file-or-folder> …
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const BUILD_METHODS = new Set([
  'moveTo', 'rMoveTo', 'lineTo', 'rLineTo', 'quadTo', 'rQuadTo', 'conicTo', 'rConicTo',
  'cubicTo', 'rCubicTo', 'close', 'arcToOval', 'arcToRotated', 'rArcTo', 'arcToTangent',
  'addRect', 'addOval', 'addArc', 'addRRect', 'addCircle', 'addPoly', 'addPath',
  'setFillType', 'setIsVolatile', 'offset', 'transform',
]);
// Read-only queries the builder also answers (same snapshot-then-query code).
const NEUTRAL = new Map([['isEmpty', 'isEmpty'], ['countPoints', 'countPoints'], ['getLastPt', 'getLastPt'], ['getBounds', 'computeBounds']]);
// Array methods that call their callback synchronously, right there.
const SYNC_ITER = new Set(['forEach', 'map', 'filter', 'reduce', 'reduceRight', 'some', 'every', 'flatMap', 'find', 'findIndex']);

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const targets = args.filter((a) => a !== '--dry');

// Owner-approved FROZEN art (hash-pinned or marked frozen): never rewritten.
const FROZEN = ['poleHandTopUnder.tsx', 'poleHandTopUnderLow.tsx', 'malletHandBack.tsx', 'malletHandPalm.tsx'];
const files = [];
const walk = (p) => {
  if (FROZEN.includes(path.basename(p))) return;
  const st = fs.statSync(p);
  if (st.isDirectory()) {
    for (const e of fs.readdirSync(p)) walk(path.join(p, e));
  } else if (/\.(ts|tsx)$/.test(p) && !p.endsWith('.d.ts')) files.push(p);
};
targets.forEach(walk);

// File-local factories like `const make = () => Skia.Path.Make();` count as
// Skia.Path.Make() too (set per file below).
let FACTORIES = new Set();
const isMakeCall = (n) => isSkiaMake(n) || (ts.isCallExpression(n) && n.arguments.length === 0 && ts.isIdentifier(n.expression) && FACTORIES.has(n.expression.text));
const isSkiaMake = (n) =>
  ts.isCallExpression(n) && n.arguments.length === 0 && ts.isPropertyAccessExpression(n.expression) &&
  n.expression.name.text === 'Make' && ts.isPropertyAccessExpression(n.expression.expression) &&
  n.expression.expression.name.text === 'Path' && ts.isIdentifier(n.expression.expression.expression) &&
  n.expression.expression.expression.text === 'Skia';

// Unwrap a builder chain rooted at Skia.Path.Make(): returns { root, calls } or null.
function chainOf(n) {
  const calls = [];
  let cur = n;
  while (ts.isCallExpression(cur) && ts.isPropertyAccessExpression(cur.expression) && BUILD_METHODS.has(cur.expression.name.text)) {
    calls.unshift(cur);
    cur = cur.expression.expression;
  }
  if (isMakeCall(cur)) return { root: cur, calls };
  return null;
}

const isFn = (n) => ts.isFunctionLike(n) && !ts.isTypeNode(n) && !ts.isMethodSignature(n) && !ts.isCallSignatureDeclaration(n);
const isLoop = (n) => ts.isForStatement(n) || ts.isForInStatement(n) || ts.isForOfStatement(n) || ts.isWhileStatement(n) || ts.isDoStatement(n);

// A callback passed straight to a sync array method: treated as inline code.
function isSyncCallback(fn) {
  const call = fn.parent;
  return (ts.isArrowFunction(fn) || ts.isFunctionExpression(fn)) && call && ts.isCallExpression(call) &&
    call.arguments[0] === fn && ts.isPropertyAccessExpression(call.expression) && SYNC_ITER.has(call.expression.name.text);
}
// The function a node "really" runs in (sync callbacks are see-through).
function effectiveFn(n) {
  let cur = n.parent;
  while (cur) {
    if (isFn(cur) && !isSyncCallback(cur)) return cur;
    cur = cur.parent;
  }
  return undefined;
}
// Repeating constructs between node and stop (exclusive): loops + sync callbacks.
function repeaters(n, stop) {
  const out = [];
  let cur = n.parent;
  while (cur && cur !== stop) {
    if (isLoop(cur) || (isFn(cur) && isSyncCallback(cur))) out.push(cur);
    cur = cur.parent;
  }
  return out;
}
// A use whose value only leaves through a `return` of fn: the function ends
// there, so nothing built later in fn can reach that returned path.
function isExitUse(c, fn) {
  if (!fn) return false;
  let cur = c;
  while (cur.parent) {
    if (ts.isReturnStatement(cur.parent)) return ts.getContainingFunction(cur.parent) === fn;
    if (isFn(cur.parent) || ts.isBlock(cur.parent) || ts.isSourceFile(cur.parent)) return false;
    cur = cur.parent;
  }
  return false;
}
const contains = (outer, inner) => inner.pos >= outer.pos && inner.end <= outer.end;

// Is the value of expression e thrown away?
function valueDiscarded(e) {
  const p = e.parent;
  if (!p) return false;
  if (ts.isExpressionStatement(p)) return true;
  if (ts.isParenthesizedExpression(p)) return valueDiscarded(p);
  if (ts.isVoidExpression(p)) return true;
  if (ts.isConditionalExpression(p) && (p.whenTrue === e || p.whenFalse === e)) return valueDiscarded(p);
  if (ts.isBinaryExpression(p) && p.operatorToken.kind === ts.SyntaxKind.CommaToken) return p.left === e || valueDiscarded(p);
  if (ts.isBinaryExpression(p) && (p.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken || p.operatorToken.kind === ts.SyntaxKind.BarBarToken) && p.right === e) return valueDiscarded(p);
  if (ts.isArrowFunction(p) && p.body === e && p.parent && ts.isCallExpression(p.parent) && ts.isPropertyAccessExpression(p.parent.expression) && p.parent.expression.name.text === 'forEach') return true;
  if (ts.isForStatement(p) && (p.incrementor === e || p.initializer === e)) return true;
  return false;
}

// Is identifier id a value reference (not a property name / declaration name / type)?
function isValueRef(id) {
  const p = id.parent;
  if (ts.isPropertyAccessExpression(p) && p.name === id) return false;
  if ((ts.isPropertyAssignment(p) || ts.isMethodDeclaration(p) || ts.isPropertyDeclaration(p) || ts.isPropertySignature(p)) && p.name === id) return false;
  if (ts.isJsxAttribute(p) && p.name === id) return false;
  if (ts.isBindingElement(p) && p.propertyName === id) return false;
  if (ts.isLabeledStatement(p) || ts.isBreakStatement(p) || ts.isContinueStatement(p)) return false;
  if (ts.isQualifiedName(p) || ts.isTypeReferenceNode(p)) return false;
  if (ts.isImportSpecifier(p) || ts.isExportSpecifier(p)) return false;
  return true;
}
function isDeclName(id) {
  const p = id.parent;
  return ((ts.isVariableDeclaration(p) || ts.isParameter(p) || ts.isBindingElement(p) || ts.isFunctionDeclaration(p) || ts.isFunctionExpression(p) || ts.isClassDeclaration(p)) && p.name === id);
}

const report = { converted: [], hold: [], filesChanged: [] };
let convertedSites = 0;

for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  if (!text.includes('Skia.Path.Make()')) continue;
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const edits = []; // {start,end,text}
  FACTORIES = new Set();
  for (const s of sf.statements) {
    if (!ts.isVariableStatement(s)) continue;
    for (const d of s.declarationList.declarations) {
      if (ts.isIdentifier(d.name) && d.initializer && ts.isArrowFunction(d.initializer) && d.initializer.parameters.length === 0 && isSkiaMake(d.initializer.body)) FACTORIES.add(d.name.text);
    }
  }
  // A factory name declared again anywhere else in the file: do not trust it.
  for (const name of [...FACTORIES]) {
    let count = 0;
    const v = (n) => { if (ts.isIdentifier(n) && n.text === name && isDeclName(n)) count++; ts.forEachChild(n, v); };
    v(sf);
    if (count !== 1) FACTORIES.delete(name);
  }
  const lineOf = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const hold = (n, why) => report.hold.push(`${file.replace(/\\/g, '/')}:${lineOf(n)} ${why}`);
  const handledRoots = new Set();

  // addOval / addCircle argument fixes for one building call.
  function callFixes(call) {
    const name = call.expression.name.text;
    if (name === 'addCircle' && call.arguments.length >= 4) return { holdWhy: 'addCircle with a 4th (isCCW) argument: SkPath ignores it, the builder honours it' };
    const fx = [];
    if (name === 'addOval') {
      const a = call.arguments;
      if (a.length === 1) fx.push({ start: a[0].end, end: a[0].end, text: ', false, 1' });
      else if (a.length === 2) fx.push({ start: a[1].end, end: a[1].end, text: ', 1' });
    }
    return { fx };
  }

  function tryDecl(decl) {
    const init = decl.initializer;
    const ch = init && chainOf(init);
    if (!ch || !ts.isIdentifier(decl.name)) return;
    const name = decl.name.text;
    const list = decl.parent;
    const stmt = list.parent;
    if (!ts.isVariableStatement(stmt)) { hold(decl, `${name}: declared outside a plain statement`); return; }
    const container = stmt.parent; // Block / SourceFile / CaseClause / ModuleBlock
    if (!('statements' in container)) { hold(decl, `${name}: unusual container`); return; }
    handledRoots.add(ch.root);
    const declFn = effectiveFn(decl);
    // Shadowing check + collect refs.
    const refs = [];
    let shadow = false;
    const visit = (n) => {
      if (ts.isIdentifier(n) && n.text === name && n !== decl.name) {
        if (isDeclName(n)) shadow = true;
        else if (isValueRef(n)) refs.push(n);
      }
      ts.forEachChild(n, visit);
    };
    // Search from the declaration onward inside the container (let/const are not hoisted for use before).
    container.statements.forEach((s) => { if (s.end > stmt.pos) visit(s); });
    if (shadow) { hold(decl, `${name}: the same name is declared again inside its scope`); return; }

    const muts = []; const neutrals = []; const cons = [];
    for (const r of refs) {
      const p = r.parent;
      if (ts.isBinaryExpression(p) && p.left === r && p.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && p.operatorToken.kind <= ts.SyntaxKind.LastAssignment) { hold(r, `${name}: reassigned`); return; }
      if (ts.isPropertyAccessExpression(p) && p.expression === r && ts.isCallExpression(p.parent) && p.parent.expression === p) {
        const m = p.name.text;
        if (BUILD_METHODS.has(m)) {
          // Walk up a chain of building calls.
          let outer = p.parent;
          const calls = [outer];
          while (ts.isPropertyAccessExpression(outer.parent) && outer.parent.expression === outer && ts.isCallExpression(outer.parent.parent) && outer.parent.parent.expression === outer.parent && BUILD_METHODS.has(outer.parent.name.text)) {
            outer = outer.parent.parent;
            calls.push(outer);
          }
          if (!valueDiscarded(outer)) { hold(r, `${name}.${m}(): the call's return value is used`); return; }
          muts.push({ ref: r, calls });
          continue;
        }
        if (NEUTRAL.has(m)) { neutrals.push({ ref: r, method: p.name }); continue; }
        if (m === 'reset' || m === 'rewind') { hold(r, `${name}.${m}(): path is reset and reused`); return; }
      }
      cons.push(r);
    }
    const chainCalls = ch.calls;
    if (muts.length === 0 && chainCalls.length === 0) return; // nothing deprecated here
    if (cons.length === 0) { hold(decl, `${name}: built but never used`); return; }
    for (const m of [...muts, ...neutrals]) {
      if (effectiveFn(m.ref) !== declFn) { hold(m.ref, `${name}: built inside a closure that may run later`); return; }
    }
    const realFn = ts.getContainingFunction(decl);
    const exits = cons.filter((c) => isExitUse(c, realFn));
    const others = cons.filter((c) => !exits.includes(c));
    const lastMut = Math.max(decl.end, ...muts.map((m) => m.ref.pos), ...neutrals.map((m) => m.ref.pos));
    for (const c of others) {
      if (c.pos < lastMut) { hold(c, `${name}: used before its last building call`); return; }
      for (const rep of repeaters(c, container)) {
        if (muts.some((m) => contains(rep, m.ref)) || neutrals.some((m) => contains(rep, m.ref))) { hold(c, `${name}: used and built again inside the same loop`); return; }
      }
    }
    // Neutral queries after the last building call are just consumers of the
    // built path; keep them only as neutral if they precede a building call.
    const allCalls = [...chainCalls, ...muts.flatMap((m) => m.calls)];
    const fx = [];
    for (const c of allCalls) {
      const r = callFixes(c);
      if (r.holdWhy) { hold(c, `${name}: ${r.holdWhy}`); return; }
      fx.push(...r.fx);
    }
    const local = [];
    // Initializer root.
    local.push({ start: ch.root.getStart(sf), end: ch.root.end, text: 'Skia.PathBuilder.Make()' });
    // Drop an explicit SkPath type annotation on the builder variable.
    let annot = '';
    if (decl.type) { annot = `: ${decl.type.getText(sf)}`; local.push({ start: decl.name.end, end: decl.type.end, text: '' }); }
    for (const n of neutrals) if (n.method.text !== NEUTRAL.get(n.method.text)) local.push({ start: n.method.getStart(sf), end: n.method.end, text: NEUTRAL.get(n.method.text) });

    const inlineBuild = (c, bname) => {
      if (ts.isShorthandPropertyAssignment(c.parent)) local.push({ start: c.end, end: c.end, text: `: ${bname}.build()` });
      else if (bname === name) local.push({ start: c.end, end: c.end, text: '.build()' });
      else local.push({ start: c.getStart(sf), end: c.end, text: `${bname}.build()` });
    };
    const single = others.length <= 1 && others.every((c) => effectiveFn(c) === declFn && repeaters(c, container).length === 0) && !annot;
    if (single) {
      for (const c of cons) inlineBuild(c, name);
    } else {
      // Builder gets its own name; the built path keeps the old one.
      let bname = `${name}B`;
      let k = 2;
      while (new RegExp(`\\b${bname}\\b`).test(text)) bname = `${name}B${k++}`;
      local.push({ start: decl.name.getStart(sf), end: decl.name.end, text: bname });
      for (const m of [...muts, ...neutrals]) local.push({ start: m.ref.getStart(sf), end: m.ref.end, text: bname });
      for (const c of exits) inlineBuild(c, bname);
      // Anchor: the container statement holding the last building ref (or the decl).
      const lastRefNode = [...muts, ...neutrals].map((m) => m.ref).sort((a, b) => b.pos - a.pos)[0];
      const anchor = lastRefNode ? container.statements.find((s) => contains(s, lastRefNode)) : stmt;
      if (!anchor) { hold(decl, `${name}: cannot place the build`); return; }
      if (others.some((c) => contains(anchor, c))) { hold(decl, `${name}: used inside its last building statement`); return; }
      if (list.declarations.length > 1 && anchor === stmt) { hold(decl, `${name}: shares a declaration list`); return; }
      const lineStart = text.lastIndexOf('\n', stmt.getStart(sf)) + 1;
      const indent = text.slice(lineStart, stmt.getStart(sf)).match(/^[ \t]*/)[0];
      // Do not split a line that has more code after the anchor.
      const after = text.slice(anchor.end, text.indexOf('\n', anchor.end) === -1 ? text.length : text.indexOf('\n', anchor.end));
      if (after.replace(/\r$/, '').trim() !== '' && !/^\s*\/\//.test(after)) { hold(decl, `${name}: more code on the line after its last building statement`); return; }
      const lineEnd = text.indexOf('\n', anchor.end);
      const at = lineEnd === -1 ? text.length : lineEnd + 1;
      local.push({ start: at, end: at, text: `${indent}const ${name}${annot} = ${bname}.build();${eol}` });
    }
    edits.push(...local, ...fx);
    report.converted.push(`${file.replace(/\\/g, '/')}:${lineOf(decl)} ${name} (${single ? 'inline build' : 'builder + build'}; ${allCalls.length} calls)`);
    convertedSites += allCalls.length;
  }

  // Pass 1: variable declarations.
  const visitDecls = (n) => {
    if (ts.isVariableDeclaration(n)) tryDecl(n);
    ts.forEachChild(n, visitDecls);
  };
  visitDecls(sf);

  // Pass 2: inline chains `Skia.Path.Make().a().b()` used as a value.
  const visitChains = (n) => {
    if (isMakeCall(n) && !handledRoots.has(n)) {
      // climb to the outermost building call
      let outer = n;
      while (ts.isPropertyAccessExpression(outer.parent) && outer.parent.expression === outer && ts.isCallExpression(outer.parent.parent) && outer.parent.parent.expression === outer.parent && BUILD_METHODS.has(outer.parent.name.text)) outer = outer.parent.parent;
      if (outer !== n) {
        const ch = chainOf(outer);
        const p = outer.parent;
        if (valueDiscarded(outer)) hold(n, 'inline chain whose result is thrown away');
        else if (ts.isPropertyAccessExpression(p) && p.expression === outer) hold(n, `inline chain followed by .${p.name.text}`);
        else {
          let bad = null; const fx = [];
          for (const c of ch.calls) { const r = callFixes(c); if (r.holdWhy) bad = r.holdWhy; else fx.push(...r.fx); }
          if (bad) hold(n, bad);
          else {
            edits.push({ start: n.getStart(sf), end: n.end, text: 'Skia.PathBuilder.Make()' }, { start: outer.end, end: outer.end, text: '.build()' }, ...fx);
            report.converted.push(`${file.replace(/\\/g, '/')}:${lineOf(n)} inline chain (${ch.calls.length} calls)`);
            convertedSites += ch.calls.length;
          }
        }
      }
    }
    ts.forEachChild(n, visitChains);
  };
  visitChains(sf);

  if (edits.length) {
    edits.sort((a, b) => b.start - a.start || b.end - a.end);
    let out = text;
    let prev = Infinity;
    for (const e of edits) {
      if (e.end > prev) throw new Error(`overlapping edits in ${file} at ${e.start}`);
      out = out.slice(0, e.start) + e.text + out.slice(e.end);
      prev = e.start;
    }
    if (out.length < text.length * 0.9) throw new Error(`refusing: ${file} would shrink`);
    if (eol === '\r\n' && /[^\r]\n/.test(out)) throw new Error(`refusing: ${file} would gain a bare LF`);
    if (!dry) fs.writeFileSync(file, out, 'utf8');
    report.filesChanged.push(file.replace(/\\/g, '/'));
  }
}

console.log(JSON.stringify({ filesChanged: report.filesChanged.length, declsConverted: report.converted.length, callSitesConverted: convertedSites, holds: report.hold.length }, null, 0));
const outDir = process.env.CODEMOD_REPORT;
if (outDir) fs.writeFileSync(outDir, JSON.stringify(report, null, 2));
