import { Avatar, type AvatarTone } from '@/components/ui/Avatar';
import { Card, CardHeader } from '@/components/ui/Card';
import type { StaffOnDuty } from '@/types/overview';

/** Avatar fills in reference order: ink, violet, lavender, graphite. */
const TONES: AvatarTone[] = ['ink', 'violet', 'lavender', 'graphite'];
const SHOWN = TONES.length;

export function StaffOnDutyCard({ staff }: { staff: StaffOnDuty[] }) {
  const shown = staff.slice(0, SHOWN);
  const more = staff.length - shown.length;

  return (
    <Card
      as="section"
      aria-labelledby="staff-on-duty-title"
      className="px-[25px] pt-5 pb-5 phone:px-4"
    >
      <CardHeader
        title={<span id="staff-on-duty-title">Staff on duty</span>}
        action={{ label: 'View all', href: '/staff' }}
      />
      <ul className="flex flex-wrap gap-[14px] phone:gap-x-2">
        {shown.map((person, i) => (
          <li key={person.id} className="flex w-[52px] flex-col items-center gap-[5px]">
            <Avatar name={person.name} size={52} tone={TONES[i]} />
            <span className="text-[11px] leading-[13px] text-muted">{person.shortName}</span>
          </li>
        ))}
        {more > 0 && (
          <li className="flex w-[52px] flex-col items-center gap-[5px]">
            <Avatar
              name={`${more} more staff on duty`}
              initials={`+${more}`}
              size={52}
              tone="white"
            />
            <span aria-hidden className="text-[11px] leading-[13px] text-muted">
              more
            </span>
          </li>
        )}
      </ul>
    </Card>
  );
}
