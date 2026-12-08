# Reading design · 2026-12-08

[文档导航](../README.md) · [设计系统](../../DESIGN.md)

## Approved direction

- Product: help learners understand mechanisms, choose algorithms and tune them.
- Character: exact, restrained, practical.
- World: mathematical notes and a computational workbench.
- Moments: the existing AI containment map and parameter/intermediate-result diagrams.
- Signature: Input → computation → Output, with explicit stages and quantities.

This is a polish pass. The white/navy identity, Chinese serif headings, English technical terms, course data, route IDs, stored progress, numerical models and interactive experiments stay in place. No generated illustration is needed: the teaching diagrams are the product's own material.

## Audit and nine passes

1. Spacing: 24/32/40/48px grouping; consistent navigation and control padding.
2. Color: retain navy/blue and scientific semantic colors; quiet secondary navigation.
3. Icons: retain the existing line arrows; use a single restrained disclosure chevron.
4. Copy: remove the stale NEW label, shorten the workbench heading, retain technical names.
5. Type: Chinese serif headings, normal tracking; 16px reading text; English subtitles at 20px desktop / 18px mobile.
6. Layout: retain section order and the split hero. Four main navigation links, a native More disclosure, and GitHub retain every destination. Lesson columns are 248px / flexible / 248px; secondary right notes appear only above 1450px. Mobile uses the existing course contents disclosure.
7. Details: consistent 8px primary controls, visible keyboard focus and tabular values.
8. Visuals: retain the real AI scope diagram and every algorithm figure; align figure padding and nested spacing.
9. Motion: remove the primary button's hover jump/shadow. Preserve parameter updates, step playback and reduced-motion support.

The shared refinement lives in `src/editorial.css`, loaded after the base styles. Page-specific lab styles continue to own chart geometry and calculations.

## Verification

- Full `npm run build` passed: content, navigation, numerical labs, exercises, accessibility render checks, TypeScript and Vite bundling. The existing large-entry-chunk warning remains; this pass does not change the course-data loading architecture.
- Nine primary AI destinations were checked at 1280px and 390px. The shared cross-site review also covered all 14 biology pages at both widths (46 page/width cases total).
- Additional 320px and 768px checks exposed a pre-existing nowrap overflow in the home research shortcuts. The shortcut strip now wraps; the production build was rechecked at 320, 768 and 1280px with no document overflow.
- A 1920px lesson check confirmed the three-column layout returns only when space permits. The 1280px article uses the wider two-column layout.
- Desktop More navigation, mobile navigation and Escape/focus return worked. All original destinations remain available.
- The production Attention sandbox accepted a temperature change to 2 and step 4, producing O = [1.053, 1.734]. The mechanism figure keeps its own horizontal scroll area on a phone.
- Home, textbook and lab screenshots were reviewed. Browser console checks reported no application errors. Existing explanatory animation, semantic chart colors and reduced-motion CSS are retained.
- Course data, interactive numerical functions, route IDs, progress storage and exercise data were not edited.

## Attribution

Process adapted from **unslop**, by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The approved direction is derived from this site's existing learning interface.
