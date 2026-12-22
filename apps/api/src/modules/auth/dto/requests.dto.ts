import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsBoolean,
  IsDefined,
  IsEmail,
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { ASSIGNABLE_ROLES, type AssignableRole } from '../../../common/auth/auth.types.js';

/*
 * Request bodies, queries and params of the Login and roles routes. Every property has its
 * validation and its @ApiProperty (there is no Swagger compiler plugin). Unknown properties are
 * refused by the global pipe. Long inputs are capped so nobody can make us hash a megabyte.
 */

const CITY_STATUSES = ['live', 'planned'] as const;

/** The field may be left out, but null is refused (@IsOptional() lets null through). */
const MayBeLeftOut = () => ValidateIf((_object, value: unknown) => value !== undefined);

// Sign-in: customer and staff apps

@ApiSchema({ name: 'OtpSendRequest' })
export class OtpSendDto {
  @ApiProperty({
    example: '+919876543210',
    description: 'Indian mobile number; 9876543210 and +91 98765 43210 also work.',
  })
  @IsString()
  @MaxLength(20)
  phone: string;
}

@ApiSchema({ name: 'OtpVerifyRequest' })
export class OtpVerifyDto {
  @ApiProperty({ example: '+919876543210' })
  @IsString()
  @MaxLength(20)
  phone: string;

  @ApiProperty({ example: '482913', description: 'The six-digit code from the SMS.' })
  @Matches(/^\d{6}$/, { message: 'Enter the six-digit code.' })
  code: string;
}

@ApiSchema({ name: 'RefreshRequest' })
export class RefreshDto {
  @ApiProperty({ example: 'rt_3q2…' })
  @IsString()
  @MaxLength(200)
  refreshToken: string;
}

@ApiSchema({ name: 'CustomerMeUpdate' })
export class UpdateCustomerMeDto {
  @ApiPropertyOptional({ example: 'Ravi Kumar' })
  @MayBeLeftOut()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: 'ravi@hotelgrand.in',
    description: 'null removes it.',
  })
  @IsOptional()
  @ValidateIf((_o, value) => value !== null)
  @IsEmail({}, { message: 'Enter a valid email.' })
  @MaxLength(254)
  email?: string | null;
}

// Sign-in: admins

@ApiSchema({ name: 'AdminLoginRequest' })
export class AdminLoginDto {
  @ApiProperty({ example: 'priya@clento.in' })
  @IsEmail({}, { message: 'Enter a valid email.' })
  @MaxLength(254)
  email: string;

  @ApiProperty({ format: 'password' })
  @IsString()
  @MinLength(1)
  @MaxLength(1024)
  password: string;

  @ApiPropertyOptional({
    default: false,
    description: 'Keep the session for 7 days instead of 12 hours.',
  })
  @IsOptional()
  @IsBoolean()
  remember?: boolean;
}

@ApiSchema({ name: 'AdminTotpRequest' })
export class AdminTotpDto {
  @ApiProperty({ example: 'ch_…' })
  @IsString()
  @MaxLength(200)
  challengeToken: string;

  @ApiPropertyOptional({
    example: '123456',
    description: 'The authenticator code. Send this or recoveryCode.',
  })
  @IsOptional()
  @Matches(/^\d{6}$/, { message: 'Enter the six-digit code.' })
  code?: string;

  @ApiPropertyOptional({ example: '7KQ2-M9XD', description: 'A recovery code, once each.' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  recoveryCode?: string;
}

@ApiSchema({ name: 'ChallengeRequest' })
export class ChallengeDto {
  @ApiProperty({ example: 'ch_…' })
  @IsString()
  @MaxLength(200)
  challengeToken: string;
}

@ApiSchema({ name: 'TotpConfirmRequest' })
export class TotpConfirmDto {
  @ApiProperty({ example: 'ch_…' })
  @IsString()
  @MaxLength(200)
  challengeToken: string;

  @ApiProperty({ example: '123456' })
  @Matches(/^\d{6}$/, { message: 'Enter the six-digit code.' })
  code: string;
}

@ApiSchema({ name: 'InviteAcceptRequest' })
export class AcceptInviteDto {
  @ApiProperty({ example: 'Priya K.' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @ApiProperty({ format: 'password', description: '12 to 128 characters, not a common password.' })
  @IsString()
  @MaxLength(1024)
  password: string;
}

@ApiSchema({ name: 'PasswordResetRequest' })
export class PasswordResetRequestDto {
  @ApiProperty({ example: 'priya@clento.in' })
  @IsEmail({}, { message: 'Enter a valid email.' })
  @MaxLength(254)
  email: string;
}

@ApiSchema({ name: 'PasswordResetConfirmRequest' })
export class PasswordResetConfirmDto {
  @ApiProperty({ example: 'rst_…' })
  @IsString()
  @MaxLength(200)
  token: string;

  @ApiProperty({ format: 'password', description: '12 to 128 characters, not a common password.' })
  @IsString()
  @MaxLength(1024)
  password: string;
}

@ApiSchema({ name: 'PasswordChangeRequest' })
export class ChangePasswordDto {
  @ApiProperty({ format: 'password' })
  @IsString()
  @MaxLength(1024)
  currentPassword: string;

  @ApiProperty({ format: 'password', description: '12 to 128 characters, not a common password.' })
  @IsString()
  @MaxLength(1024)
  newPassword: string;
}

// Paths

export class IdParamDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  id: string;
}

export class InviteTokenParamDto {
  @ApiProperty({ example: 'inv_…' })
  @IsString()
  @MaxLength(200)
  token: string;
}

// Lists

export class PageQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 25 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}

export class TeamQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: ['active', 'invited'] })
  @IsOptional()
  @IsIn(['active', 'invited'])
  status?: 'active' | 'invited';
}

export class AuditQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  actorId?: string;

  @ApiPropertyOptional({ example: 'team.member_changed' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  action?: string;

  @ApiPropertyOptional({ example: 'user' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  entityType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  entityId?: string;

  @ApiPropertyOptional({ format: 'date', description: 'IST calendar day, inclusive.' })
  @IsOptional()
  @IsISO8601({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Use YYYY-MM-DD.' })
  from?: string;

  @ApiPropertyOptional({ format: 'date', description: 'IST calendar day, inclusive.' })
  @IsOptional()
  @IsISO8601({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Use YYYY-MM-DD.' })
  to?: string;
}

// Team

@ApiSchema({ name: 'TeamInviteRequest' })
export class InviteDto {
  @ApiProperty({ example: 'venu@clento.in' })
  @IsEmail({}, { message: 'Enter a valid email.' })
  @MaxLength(254)
  email: string;

  @ApiProperty({ enum: ASSIGNABLE_ROLES })
  @IsIn(ASSIGNABLE_ROLES)
  role: AssignableRole;

  @ApiProperty()
  @IsBoolean()
  allCities: boolean;

  @ApiProperty({ type: [String], format: 'uuid', description: 'Ignored when allCities is true.' })
  @IsUUID('all', { each: true })
  @ArrayMaxSize(50)
  cityIds: string[];
}

@ApiSchema({ name: 'TeamMemberUpdate' })
export class UpdateMemberDto {
  @ApiPropertyOptional({ enum: ASSIGNABLE_ROLES })
  @IsOptional()
  @IsIn(ASSIGNABLE_ROLES)
  role?: AssignableRole;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  allCities?: boolean;

  @ApiPropertyOptional({ type: [String], format: 'uuid' })
  @IsOptional()
  @IsUUID('all', { each: true })
  @ArrayMaxSize(50)
  cityIds?: string[];
}

// Role permissions

@ApiSchema({ name: 'AreaPermissions' })
export class AreaFlagsDto {
  @ApiProperty() @IsBoolean() orders: boolean;
  @ApiProperty() @IsBoolean() products: boolean;
  @ApiProperty() @IsBoolean() inventory: boolean;
  @ApiProperty() @IsBoolean() bookings: boolean;
  @ApiProperty() @IsBoolean() customers: boolean;
  @ApiProperty() @IsBoolean() staff: boolean;
  @ApiProperty() @IsBoolean() contracts: boolean;
  @ApiProperty() @IsBoolean() complaints: boolean;
  @ApiProperty() @IsBoolean() finance: boolean;
  @ApiProperty() @IsBoolean() settings: boolean;
}

@ApiSchema({ name: 'RolePermissionRows' })
export class RolesMatrixDto {
  @ApiProperty({ type: AreaFlagsDto })
  @IsDefined()
  @ValidateNested()
  @Type(() => AreaFlagsDto)
  owner: AreaFlagsDto;

  @ApiProperty({ type: AreaFlagsDto })
  @IsDefined()
  @ValidateNested()
  @Type(() => AreaFlagsDto)
  operations: AreaFlagsDto;

  @ApiProperty({ type: AreaFlagsDto })
  @IsDefined()
  @ValidateNested()
  @Type(() => AreaFlagsDto)
  store: AreaFlagsDto;

  @ApiProperty({ type: AreaFlagsDto })
  @IsDefined()
  @ValidateNested()
  @Type(() => AreaFlagsDto)
  finance: AreaFlagsDto;
}

@ApiSchema({ name: 'RolePermissions' })
export class PermissionMatrixDto {
  @ApiProperty({ type: RolesMatrixDto })
  @IsDefined()
  @ValidateNested()
  @Type(() => RolesMatrixDto)
  roles: RolesMatrixDto;
}

// Cities

@ApiSchema({ name: 'CityCreate' })
export class CreateCityDto {
  @ApiProperty({ example: 'bengaluru', description: 'Lower-case letters and hyphens.' })
  @Matches(/^[a-z]+(?:-[a-z]+)*$/, { message: 'Use lower-case letters and hyphens.' })
  @MaxLength(40)
  code: string;

  @ApiProperty({ example: 'Bengaluru' })
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  name: string;

  @ApiProperty({ enum: CITY_STATUSES })
  @IsIn(CITY_STATUSES)
  status: 'live' | 'planned';
}

@ApiSchema({ name: 'CityUpdate' })
export class UpdateCityDto {
  @ApiPropertyOptional({ example: 'Bengaluru' })
  @MayBeLeftOut()
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  name?: string;

  @ApiPropertyOptional({ enum: CITY_STATUSES })
  @MayBeLeftOut()
  @IsIn(CITY_STATUSES)
  status?: 'live' | 'planned';
}
