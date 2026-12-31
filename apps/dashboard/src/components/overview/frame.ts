/*
 * Overview sizing, shared by the page and its skeleton. --plot-h is the chart's plot height: the
 * viewport height less everything else in the left column, so the page fits one screen, between
 * a floor and 500px. Up to 840px tall the gaps, the hero (--hero-h, see HeroCard) and the stat
 * tiles (StatCard shape tile) tighten, so the plot keeps a useful height down to about 730px;
 * below its floor the main region scrolls instead.
 */
export const OVERVIEW_FRAME = [
  '@container pb-[18px]',
  '[--ov-gap:var(--card-gap)] [--hero-h:218px] [--plot-h:clamp(240px,calc(100dvh-587px),500px)]',
  '[@media(max-height:840px)]:[--ov-gap:14px]',
  '[@media(max-height:840px)]:[--hero-h:172px]',
  '[@media(max-height:840px)]:[--plot-h:clamp(210px,calc(100dvh-507px),500px)]',
  // Upright tablets: a set height, not one from their tall screen.
  'tablet:[--plot-h:320px]',
].join(' ');
