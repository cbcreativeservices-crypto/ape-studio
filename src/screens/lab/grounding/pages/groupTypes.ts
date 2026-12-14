/** One built page in a page group, placed by its lesson number (capstone = 13). */
import { createElement, type ComponentType } from 'react';
import type { PageCtx, PageDef } from '../../kit/PagedLab';

export type GroupPage = { num: number; page: PageDef };

/**
 * GUIDE PREVIEW (dev web harness only, 2026-12-14 audit): the same pages with
 * each page's own guided walk switched on (`walkHost`), so a guide can be
 * walked on screen before Phase 6. Only `#labpreview/<Lab>Guide`
 * (src/dev/webPreviews.tsx, DEV + WEB) asks for it; the lab screens default
 * to the plain pages, so nothing a learner can reach shows a guide yet.
 */
export function withGuidePreview(pages: readonly PageDef[]): PageDef[] {
  return pages.map((p) => {
    const Inner = p.Component as ComponentType<{ ctx: PageCtx; walkHost?: boolean }>;
    const Component = ({ ctx }: { ctx: PageCtx }) => createElement(Inner, { ctx, walkHost: true });
    return { ...p, Component };
  });
}
