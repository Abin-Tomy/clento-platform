export interface StaffMember {
  id: string;
  name: string;
  /** First name, shown under avatars. */
  shortName: string;
  role: string;
  onDutyToday: boolean;
}
