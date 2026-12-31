import { AccountFirstName } from '@/components/session/AccountFirstName';
import { Button } from '@/components/ui/Button';
import { Illustration } from '@/components/ui/Illustration';
import { HeroLine, type HeroLineProps } from './HeroLine';

export interface HeroCardProps extends HeroLineProps {
  firstName: string;
}

/*
 * 03-overview hero: flat mist card, --hero-h tall (218px; 172px up to 840px tall, see
 * OVERVIEW_FRAME in frame.ts). The illustration stays inside the card: 12px from its top and
 * bottom, 40px from the right (clear of the 56px corner), its width following its aspect ratio.
 * Phones: the card is as tall as its text, with a small illustration beside the button.
 * The important height and width classes override the inline size from the height prop.
 */
export function HeroCard({ firstName, ...line }: HeroCardProps) {
  return (
    <section
      aria-labelledby="overview-hero-title"
      className="relative h-[var(--hero-h)] rounded-hero bg-mist pt-[38px] pl-[34px] phone:h-auto phone:p-5! [@media(max-height:840px)]:pt-[24px]"
    >
      {/* First in the markup, so the text sits above it without a z-index: that would give the text
          its own layer, and its edges would flicker during the theme change. */}
      <Illustration
        name="clean-up"
        height={194}
        className="pointer-events-none absolute top-3 right-10 hidden aspect-473/359 h-[calc(var(--hero-h)-24px)]! w-auto! @min-[560px]:inline-block phone:top-auto phone:right-4 phone:bottom-2.5 phone:inline-block phone:h-[64px]!"
      />
      <div className="relative max-w-[300px] phone:max-w-none">
        <h2
          id="overview-hero-title"
          className="title text-[36px] phone:text-[28px]! [@media(max-height:840px)]:text-[32px]"
        >
          Hi <AccountFirstName fallback={firstName} />,
        </h2>
        <HeroLine {...line} />
        <Button href="/assign-staff" className="mt-[17px] [@media(max-height:840px)]:mt-3">
          Assign staff
        </Button>
      </div>
    </section>
  );
}
