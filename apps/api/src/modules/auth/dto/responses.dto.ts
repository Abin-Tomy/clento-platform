import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import {
  ADMIN_ROLES,
  type AdminRole,
  ASSIGNABLE_ROLES,
  type AssignableRole,
  PERMISSION_AREAS,
  type PermissionArea,
  ROLES,
  type Role,
} from '../../../common/auth/auth.types.js';

/* Response shapes of the Login and roles routes, for the OpenAPI file and the generated client. */

const dateTime = { type: String, format: 'date-time' } as const;

@ApiSchema({ name: 'TokenPair' })
export class TokenPairDto {
  @ApiProperty({ description: 'Send as `Authorization: Bearer <token>`. Valid 15 minutes.' })
  accessToken: string;

  @ApiProperty(dateTime)
  accessTokenExpiresAt: Date;

  @ApiProperty({
    description:
      'Keep it secret (secure storage on the phone, an httpOnly cookie on the dashboard server). Each refresh returns a new one.',
  })
  refreshToken: string;

  @ApiProperty(dateTime)
  refreshTokenExpiresAt: Date;
}

@ApiSchema({ name: 'CustomerSignIn' })
export class CustomerSignInDto extends TokenPairDto {
  @ApiProperty({ description: 'True at the first sign-in: go to the company set-up screens.' })
  isNewUser: boolean;
}

@ApiSchema({ name: 'TotpConfirmed' })
export class TotpConfirmedDto extends TokenPairDto {
  @ApiProperty({ type: [String], example: ['7KQ2-M9XD'], description: 'Ten codes, shown once.' })
  recoveryCodes: string[];
}

@ApiSchema({ name: 'OtpSent' })
export class OtpSentDto {
  @ApiProperty({ type: 'integer', example: 60 })
  resendAfterSeconds: number;

  @ApiProperty({ type: 'integer', example: 300 })
  expiresInSeconds: number;
}

@ApiSchema({ name: 'CustomerMe' })
export class CustomerMeDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: '+919876543210' })
  phone: string;

  @ApiProperty({ type: String, nullable: true })
  name: string | null;

  @ApiProperty({ type: String, nullable: true })
  email: string | null;

  @ApiProperty(dateTime)
  createdAt: Date;
}

@ApiSchema({ name: 'StaffMe' })
export class StaffMeDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: '+919876543210' })
  phone: string;

  @ApiProperty({ type: String, nullable: true })
  name: string | null;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  cityId: string | null;
}

@ApiSchema({ name: 'City' })
export class CityDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'hyderabad' })
  code: string;

  @ApiProperty({ example: 'Hyderabad' })
  name: string;

  @ApiProperty({ enum: ['live', 'planned'] })
  status: 'live' | 'planned';
}

@ApiSchema({ name: 'CityList' })
export class CityListDto {
  @ApiProperty({ type: [CityDto] })
  items: CityDto[];
}

@ApiSchema({ name: 'ChallengeStart' })
export class ChallengeStartDto {
  @ApiProperty({ description: 'For the second step only. Valid 5 minutes, one use.' })
  challengeToken: string;

  @ApiProperty({ enum: ['totp', 'totp-setup'] })
  next: 'totp' | 'totp-setup';
}

@ApiSchema({ name: 'TotpSetup' })
export class TotpSetupDto {
  @ApiProperty({ example: 'JBSWY3DPEHPK3PXP', description: 'For typing in by hand.' })
  secret: string;

  @ApiProperty({ description: 'Show as a QR code.' })
  otpauthUrl: string;
}

@ApiSchema({ name: 'InviteInviter' })
export class InviterDto {
  @ApiProperty({ type: String, nullable: true })
  name: string | null;
}

@ApiSchema({ name: 'InviteInfo' })
export class InviteInfoDto {
  @ApiProperty()
  email: string;

  @ApiProperty({ enum: ASSIGNABLE_ROLES })
  role: AssignableRole;

  @ApiProperty({ type: InviterDto })
  invitedBy: InviterDto;

  @ApiProperty(dateTime)
  expiresAt: Date;
}

@ApiSchema({ name: 'AdminMe' })
export class AdminMeDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ type: String, nullable: true })
  name: string | null;

  @ApiProperty({ type: String, nullable: true })
  email: string | null;

  @ApiProperty({ enum: ADMIN_ROLES })
  role: AdminRole;

  @ApiProperty({
    enum: PERMISSION_AREAS,
    isArray: true,
    description: 'What this person may use now.',
  })
  permissions: PermissionArea[];

  @ApiProperty()
  allCities: boolean;

  @ApiProperty({ type: [String], format: 'uuid', description: 'Empty when allCities is true.' })
  cityIds: string[];
}

@ApiSchema({ name: 'TeamMember' })
export class TeamMemberDto {
  @ApiProperty({ format: 'uuid', description: "For an invite, the invite's id." })
  id: string;

  @ApiProperty({ type: String, nullable: true, description: 'null until the invite is accepted.' })
  name: string | null;

  @ApiProperty()
  email: string;

  @ApiProperty({ enum: ADMIN_ROLES })
  role: AdminRole;

  @ApiProperty()
  allCities: boolean;

  @ApiProperty({ type: [String], format: 'uuid' })
  cityIds: string[];

  @ApiProperty({ enum: ['active', 'invited'] })
  status: 'active' | 'invited';

  @ApiProperty({ ...dateTime, nullable: true })
  lastSignInAt: Date | null;

  @ApiProperty({ ...dateTime, nullable: true })
  invitedAt: Date | null;
}

@ApiSchema({ name: 'TeamPage' })
export class TeamPageDto {
  @ApiProperty({ type: [TeamMemberDto] })
  items: TeamMemberDto[];

  @ApiProperty({ type: 'integer' })
  page: number;

  @ApiProperty({ type: 'integer' })
  pageSize: number;

  @ApiProperty({ type: 'integer' })
  total: number;
}

@ApiSchema({ name: 'AuditActor' })
export class AuditActorDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ type: String, nullable: true })
  name: string | null;

  @ApiProperty({ enum: ROLES, nullable: true })
  role: Role | null;
}

@ApiSchema({ name: 'AuditEntry' })
export class AuditEntryDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty(dateTime)
  at: Date;

  @ApiProperty({ type: AuditActorDto, nullable: true, description: 'null for system actions.' })
  actor: AuditActorDto | null;

  @ApiProperty({ example: 'team.member_changed' })
  action: string;

  @ApiProperty({ example: 'user' })
  entityType: string;

  @ApiProperty({ type: String, nullable: true })
  entityId: string | null;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    nullable: true,
    example: { role: ['store', 'operations'] },
    description: 'Each changed field, before and after.',
  })
  changes: unknown;

  @ApiProperty({ type: String, nullable: true })
  requestId: string | null;
}

@ApiSchema({ name: 'AuditPage' })
export class AuditPageDto {
  @ApiProperty({ type: [AuditEntryDto] })
  items: AuditEntryDto[];

  @ApiProperty({ type: 'integer' })
  page: number;

  @ApiProperty({ type: 'integer' })
  pageSize: number;

  @ApiProperty({ type: 'integer' })
  total: number;
}
