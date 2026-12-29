/*
 * Light or dark theme. <html data-theme> is what globals.css reads. Light is the default for
 * everyone, whatever their system is set to; dark is a choice made with the toggle, and the only
 * one saved.
 */
export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'clento.theme';

/** Runs in <head> before the first paint, so a dark page never flashes white. */
export const THEME_SCRIPT = `(function(){var t;try{t=localStorage.getItem(${JSON.stringify(STORAGE_KEY)})}catch(e){}document.documentElement.dataset.theme=t==='dark'?'dark':'light'})()`;

// This page view's choice when localStorage is unavailable (private mode, blocked storage).
let memory: Theme = 'light';

function savedTheme(): Theme {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return memory;
  }
}

function save(theme: Theme): void {
  memory = theme;
  try {
    if (theme === 'dark') window.localStorage.setItem(STORAGE_KEY, theme);
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage unavailable: memory keeps it for this page view.
  }
}

/** Puts the theme on the page at once: colours do not fade one by one (data-theme-switch). */
function apply(theme: Theme): void {
  const root = document.documentElement;
  if (root.dataset.theme === theme) return;
  const revealing = 'themeSwitch' in root.dataset;
  root.dataset.themeSwitch ??= '';
  root.dataset.theme = theme;
  if (revealing) return;
  // Settle the new colours while transitions are off, then turn them back on.
  void window.getComputedStyle(document.body).color;
  delete root.dataset.themeSwitch;
}

/** Applies the saved theme and follows the other tabs. Returns the clean-up. */
export function watchTheme(): () => void {
  const sync = () => apply(savedTheme());
  sync();
  window.addEventListener('storage', sync);
  return () => window.removeEventListener('storage', sync);
}

/** The switch being animated. Its animation is known once the browser has both pictures. */
let running: { from: Theme; animation?: Animation } | null = null;

/**
 * Switches the theme. The new one opens out of `origin` (the toggle) as a circle that grows to
 * the farthest corner; the animation is theme-reveal in globals.css. A click while it runs turns
 * the circle around where it is. Starting a second transition instead would first finish the
 * running one at once, and everything the circle had not reached yet would flash.
 */
export function toggleTheme(origin: Element): void {
  const root = document.documentElement;
  const from = savedTheme();
  const next: Theme = from === 'dark' ? 'light' : 'dark';
  save(next);

  if (running && running.animation?.playState !== 'finished') {
    // Without an animation yet, the running switch reads the saved theme when it gets there.
    // Not reverse(): on a circle that has only just started, that jumps to the end first.
    running.animation?.updatePlaybackRate(next === running.from ? -1 : 1);
    return;
  }
  if (!document.startViewTransition) {
    apply(next);
    return;
  }

  const box = origin.getBoundingClientRect();
  // The phone menu's circle starts at the icon, but the whole row is the toggle.
  const pressArea = (origin.closest('button') ?? origin).getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );
  root.style.setProperty('--reveal-x', `${x}px`);
  root.style.setProperty('--reveal-y', `${y}px`);
  root.style.setProperty('--reveal-r', `${Math.ceil(radius)}px`);
  root.dataset.themeSwitch = 'reveal';

  /*
   * While the pictures are up, the browser sends every press to <html>, not to what is under the
   * pointer. Left alone, quick clicks on the toggle become a double or triple click on the page,
   * which selects its first text (the breadcrumb). So a press here selects nothing, and one on
   * the toggle turns the circle around.
   */
  const presses = new AbortController();
  document.addEventListener(
    'mousedown',
    (event) => {
      if (event.target !== root) return;
      event.preventDefault();
      const { left, right, top, bottom } = pressArea;
      const onToggle =
        event.clientX >= left &&
        event.clientX <= right &&
        event.clientY >= top &&
        event.clientY <= bottom;
      if (event.button === 0 && onToggle) toggleTheme(origin);
    },
    { signal: presses.signal },
  );

  const transition = document.startViewTransition(() => apply(savedTheme()));
  const run: NonNullable<typeof running> = { from };
  running = run;

  // The page is already in the new theme, under the circle. If the circle has closed again, the
  // page goes back before the pictures are taken away, so the saved theme is always what is left.
  const settle = () => apply(savedTheme());
  transition.ready.then(
    () => {
      if (savedTheme() === from) {
        // Clicked again before the circle appeared: nothing to turn around.
        transition.skipTransition();
        settle();
        return;
      }
      run.animation = root
        .getAnimations({ subtree: true })
        .find(
          (animation) =>
            animation.effect instanceof KeyframeEffect &&
            animation.effect.pseudoElement === '::view-transition-new(root)',
        );
      run.animation?.finished.then(settle, () => {});
    },
    // Skipped, for example in a hidden tab: the theme is applied either way.
    () => {},
  );
  void transition.finished.finally(() => {
    presses.abort();
    if (running !== run) return;
    running = null;
    settle();
    delete root.dataset.themeSwitch;
  });
}
