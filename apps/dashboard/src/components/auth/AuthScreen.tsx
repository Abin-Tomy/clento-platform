import type { ReactNode } from 'react';
import { Logo } from '@/components/brand/Logo';
import { Illustration } from '@/components/ui/Illustration';

/*
 * Full-screen layout, from design/screens/20-login.png (1440x900), shared by sign-in, the
 * authenticator steps, forgot and reset password, and accepting an invite. From 900px wide the
 * page fills the viewport (at least 640px tall): the dark panel takes the right --panel-w (712px
 * at 1300px wide, the reference card) and its wave edge stretches with the screen height; the
 * illustration and the form are centred vertically. Below 900px it stacks (art on top, form
 * below). Decorative shapes sit in % of the illustration box so they scale with it.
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
  { right: 332, top: '7%', size: 74 },
  { right: 48, top: '31%', size: 44 },
  { right: 50, top: '75%', size: 140 },
];

/** The panel's wave edge, in 0–1 units of the panel box (traced at 712x760). */
const WAVE =
  'M 0.0716 0 C 0.0691 0.0043 0.06 0.0175 0.0562 0.0263 C 0.0524 0.0351 0.0508 0.0438 0.0492 0.0526 C 0.0475 0.0614 0.0461 0.0701 0.0463 0.0789 C 0.0466 0.0878 0.0487 0.0964 0.0506 0.1053 C 0.0524 0.1141 0.0548 0.1228 0.0576 0.1316 C 0.0604 0.1404 0.0636 0.1491 0.0674 0.1579 C 0.0712 0.1667 0.0756 0.1754 0.0801 0.1842 C 0.0846 0.193 0.0895 0.2017 0.0941 0.2105 C 0.0987 0.2193 0.1035 0.228 0.1081 0.2368 C 0.1128 0.2457 0.1176 0.2543 0.1222 0.2632 C 0.1268 0.272 0.1317 0.2807 0.1362 0.2895 C 0.1407 0.2983 0.1449 0.307 0.1489 0.3158 C 0.1528 0.3246 0.1566 0.3333 0.1601 0.3421 C 0.1636 0.3509 0.1671 0.3596 0.1699 0.3684 C 0.1728 0.3772 0.1751 0.3859 0.177 0.3947 C 0.1788 0.4036 0.1805 0.4122 0.1812 0.4211 C 0.1819 0.4299 0.1816 0.4386 0.1812 0.4474 C 0.1808 0.4562 0.1801 0.4649 0.1784 0.4737 C 0.1767 0.4825 0.1744 0.4912 0.1713 0.5 C 0.1683 0.5088 0.164 0.5175 0.1601 0.5263 C 0.1562 0.5351 0.152 0.5438 0.1475 0.5526 C 0.143 0.5614 0.1383 0.5701 0.1334 0.5789 C 0.1285 0.5878 0.1233 0.5964 0.118 0.6053 C 0.1126 0.6141 0.1065 0.6228 0.1011 0.6316 C 0.0958 0.6404 0.091 0.6491 0.0857 0.6579 C 0.0803 0.6667 0.074 0.6754 0.0688 0.6842 C 0.0636 0.693 0.0594 0.7017 0.0548 0.7105 C 0.0501 0.7193 0.0452 0.728 0.0407 0.7368 C 0.0362 0.7457 0.032 0.7543 0.0281 0.7632 C 0.0242 0.772 0.0199 0.7807 0.0169 0.7895 C 0.0138 0.7983 0.0119 0.807 0.0098 0.8158 C 0.0077 0.8246 0.0056 0.8333 0.0042 0.8421 C 0.0028 0.8509 0.0021 0.8596 0.0014 0.8684 C 0.0007 0.8772 -0.0003 0.8859 0 0.8947 C 0.0003 0.9036 0.0014 0.9122 0.0028 0.9211 C 0.0042 0.9299 0.0063 0.9386 0.0084 0.9474 C 0.0105 0.9562 0.0126 0.9649 0.0154 0.9737 C 0.0183 0.9825 0.0236 0.9957 0.0253 1 L 1 1 L 1 0 Z';

export function AuthScreen({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-white [--panel-w:clamp(560px,55%,820px)] min-[900px]:block min-[900px]:h-dvh min-[900px]:min-h-[640px]">
      <svg aria-hidden width="0" height="0" className="absolute">
        <defs>
          <clipPath id="login-wave" clipPathUnits="objectBoundingBox">
            <path d={WAVE} />
          </clipPath>
        </defs>
      </svg>

      {/* Brand side: logo, illustration, footer */}
      <div className="relative px-6 pt-6 pb-20 min-[900px]:static min-[900px]:p-0 phone:pb-12">
        <Logo
          tone="on-light"
          className="relative z-10 min-[900px]:absolute min-[900px]:top-10 min-[900px]:left-[46px]"
        />
        <div className="min-[900px]:absolute min-[900px]:inset-y-0 min-[900px]:right-[calc(var(--panel-w)-80px)] min-[900px]:left-0 min-[900px]:flex min-[900px]:items-center min-[900px]:justify-center min-[900px]:pl-20">
          <div className="relative mx-auto mt-12 aspect-[473/359] w-full max-w-[400px] min-[900px]:mt-0 min-[900px]:max-w-[min(553px,70dvh)] phone:mt-5 phone:max-w-[210px]">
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
        </div>
        <p className="hidden text-[11px] leading-[13px] text-muted min-[900px]:absolute min-[900px]:bottom-[34px] min-[900px]:left-[46px] min-[900px]:block">
          Clento housekeeping platform
          <br />
          Powered by Zyvex Tech
        </p>
      </div>

      {/* Dark panel with the sign-in form */}
      <section
        aria-labelledby="auth-title"
        className="login-panel relative flex-1 px-6 pt-10 pb-8 text-white min-[900px]:absolute min-[900px]:inset-y-0 min-[900px]:right-0 min-[900px]:flex min-[900px]:w-(--panel-w) min-[900px]:items-center min-[900px]:py-0 min-[900px]:pr-10 min-[900px]:pl-[18%]"
      >
        {PANEL_DOTS.map((dot) => (
          <span
            key={dot.top}
            aria-hidden
            className="absolute hidden rounded-full bg-white/5 min-[900px]:block"
            style={{ right: dot.right, top: dot.top, width: dot.size, height: dot.size }}
          />
        ))}
        <div className="relative mx-auto w-full max-w-[380px]">
          <h1
            id="auth-title"
            className="title mt-1 text-[40px] tracking-[-0.015em] text-white min-[900px]:text-[42px]"
          >
            {title}
          </h1>
          <p className="mt-2.5 mb-[30px] text-sm leading-[18px] text-white/65">{subtitle}</p>
          {children}
        </div>
        <p className="relative mt-10 text-center text-[11px] text-white/40 min-[900px]:absolute min-[900px]:right-[47px] min-[900px]:bottom-[34px] min-[900px]:mt-0">
          Need help? support@clento.in
        </p>
      </section>
    </main>
  );
}
