import type { Metadata } from 'next';
import { LoginForm } from '@/components/auth/LoginForm';
import { Logo } from '@/components/brand/Logo';
import { Illustration } from '@/components/ui/Illustration';

export const metadata: Metadata = { title: 'Sign in' };

/*
 * Positions are measured from design/screens/20-login.png (1440x900): card 1300x760 at 70px
 * margins, radius 56. From 900px wide the card keeps that layout; the art scales down with
 * the space left of the dark panel. Below 900px the card stacks (art on top, form below).
 * Decorative shapes sit in % of the illustration box so they scale with it.
 */
const DOTS = [
  { left: '27.5%', top: '-13.3%', width: '6.5%' },
  { left: '72%', top: '-6.7%', width: '8%' },
  { left: '-2.2%', top: '6%', width: '16.6%' },
  { left: '-5.8%', top: '61.9%', width: '8%' },
  { left: '64%', top: '108.6%', width: '13%' },
];

/** Faint circles on the dark panel, from its right edge (desktop only). */
const PANEL_DOTS = [
  { right: 332, top: 54, size: 74 },
  { right: 48, top: 238, size: 44 },
  { right: 50, top: 570, size: 140 },
];

export default function LoginPage() {
  return (
    <main className="page-glow flex min-h-dvh items-center justify-center p-3 min-[900px]:p-[70px]">
      <div className="login-card relative flex w-full max-w-[1300px] flex-col overflow-hidden min-[900px]:block min-[900px]:h-[760px]">
        {/* Brand side: logo, illustration, footer */}
        <div className="relative px-6 pt-6 pb-20 min-[900px]:static min-[900px]:p-0">
          <Logo
            tone="on-light"
            className="relative z-10 min-[900px]:absolute min-[900px]:top-10 min-[900px]:left-[46px]"
          />
          <div className="relative mx-auto mt-12 aspect-[473/359] w-full max-w-[400px] min-[900px]:absolute min-[900px]:top-[148px] min-[900px]:left-20 min-[900px]:mt-0 min-[900px]:w-[min(553px,calc(100%-663px))] min-[900px]:max-w-none">
            <span
              aria-hidden
              className="login-blob absolute"
              style={{ left: '2.7%', top: '-1%', width: '89.9%', height: '114.5%' }}
            />
            <span
              aria-hidden
              className="login-blob-inner absolute"
              style={{ left: '19%', top: '29%', width: '63.3%', height: '68.1%' }}
            />
            {DOTS.map((dot) => (
              <span
                key={`${dot.left}-${dot.top}`}
                aria-hidden
                className="absolute aspect-square rounded-full bg-pale-soft mix-blend-multiply"
                style={dot}
              />
            ))}
            <Illustration
              name="clean-up"
              tone="login"
              height={420}
              className="absolute inset-0 h-full! w-full!"
            />
          </div>
          <p className="hidden text-[11px] leading-[13px] text-muted min-[900px]:absolute min-[900px]:bottom-[34px] min-[900px]:left-[46px] min-[900px]:block">
            Clento housekeeping platform · Hyderabad
            <br />
            Powered by Zyvex Tech
          </p>
        </div>

        {/* Dark panel with the sign-in form */}
        <section
          aria-labelledby="login-title"
          className="login-panel relative px-6 pt-10 pb-8 text-white min-[900px]:absolute min-[900px]:inset-y-0 min-[900px]:right-0 min-[900px]:w-[712px] min-[900px]:p-0"
        >
          {PANEL_DOTS.map((dot) => (
            <span
              key={dot.top}
              aria-hidden
              className="absolute hidden rounded-full bg-white/5 min-[900px]:block"
              style={{ right: dot.right, top: dot.top, width: dot.size, height: dot.size }}
            />
          ))}
          <div className="relative mx-auto w-full max-w-[380px] min-[900px]:absolute min-[900px]:top-[116px] min-[900px]:right-[130px] min-[900px]:w-[380px]">
            <h1
              id="login-title"
              className="title mt-1 text-[40px] tracking-[-0.015em] text-white min-[900px]:text-[42px]"
            >
              Welcome back
            </h1>
            <p className="mt-2.5 mb-[30px] text-sm leading-[18px] text-white/65">
              Sign in to manage bookings, orders and crews for Hyderabad.
            </p>
            <LoginForm />
          </div>
          <p className="relative mt-10 text-center text-[11px] text-white/40 min-[900px]:absolute min-[900px]:right-[47px] min-[900px]:bottom-[34px] min-[900px]:mt-0">
            Need help? support@clento.in
          </p>
        </section>
      </div>
    </main>
  );
}
