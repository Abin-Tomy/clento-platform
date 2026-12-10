import { Button } from '@/components/ui/Button';
import { Illustration } from '@/components/ui/Illustration';
import { HeroLine, type HeroLineProps } from './HeroLine';

export interface HeroCardProps extends HeroLineProps {
  firstName: string;
}

/** 03-overview hero: 218px flat mist card, illustration overflowing it top and bottom. */
export function HeroCard({ firstName, ...line }: HeroCardProps) {
  return (
    <section
      aria-labelledby="overview-hero-title"
      className="relative h-[218px] rounded-hero bg-mist pt-[38px] pl-[34px]"
    >
      <div className="relative z-10 max-w-[300px]">
        <h2 id="overview-hero-title" className="title text-[36px]">
          Hi {firstName},
        </h2>
        <HeroLine {...line} />
        <Button href="/assign-staff" className="mt-[17px]">
          Assign staff
        </Button>
      </div>
      <Illustration
        name="clean-up"
        height={228}
        className="pointer-events-none absolute -top-1.5 right-2 hidden @min-[560px]:inline-block"
      />
    </section>
  );
}
