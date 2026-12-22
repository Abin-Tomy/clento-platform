import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AdminCaller } from '../../common/auth/auth.types.js';
import {
  AnyAdmin,
  CurrentUser,
  OwnerOrSuperAdmin,
  RequirePermission,
} from '../../common/auth/decorators.js';
import { Meta, type RequestMeta } from '../../common/http/request-meta.js';
import { RouteGroup } from '../../common/http/route-groups.js';
import { ApiErrorResponse } from '../../common/openapi/error-schema.js';
import { AccountService } from './account.service.js';
import {
  AuditQueryDto,
  ChangePasswordDto,
  CreateCityDto,
  IdParamDto,
  InviteDto,
  PermissionMatrixDto,
  TeamQueryDto,
  UpdateCityDto,
  UpdateMemberDto,
} from './dto/requests.dto.js';
import {
  AdminMeDto,
  AuditPageDto,
  CityDto,
  CityListDto,
  TeamMemberDto,
  TeamPageDto,
} from './dto/responses.dto.js';
import { SettingsService } from './settings.service.js';
import { TeamService } from './team.service.js';

const DEFAULT_PAGE_SIZE = 25;

/** Who is signed in, for the dashboard shell (rail profile, avatar, city switcher, menu). */
@ApiTags('admin: account')
@Controller(`${RouteGroup.Admin}/me`)
export class AdminMeController {
  constructor(private readonly account: AccountService) {}

  @AnyAdmin()
  @Get()
  @ApiOperation({ summary: 'Who is signed in, their permissions and cities.' })
  @ApiOkResponse({ type: AdminMeDto })
  @ApiErrorResponse(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED: no valid token; refresh.')
  async me(@CurrentUser() caller: AdminCaller): Promise<AdminMeDto> {
    return this.account.admin(caller, await this.account.user(caller));
  }

  @AnyAdmin()
  @Post('password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Change their own password. Ends their other sessions.' })
  @ApiNoContentResponse()
  @ApiErrorResponse(HttpStatus.UNAUTHORIZED, 'INVALID_CREDENTIALS: the current password is wrong.')
  @ApiErrorResponse(HttpStatus.BAD_REQUEST, 'PASSWORD_TOO_WEAK: too short, too long or too common.')
  @ApiErrorResponse(
    HttpStatus.TOO_MANY_REQUESTS,
    'SIGN_IN_LOCKED: too many wrong passwords; see Retry-After.',
  )
  async changePassword(
    @CurrentUser() caller: AdminCaller,
    @Body() body: ChangePasswordDto,
    @Meta() meta: RequestMeta,
  ): Promise<void> {
    await this.account.changePassword(caller, body.currentPassword, body.newPassword, meta);
  }
}

/** The Team and roles tab of Settings. */
@ApiTags('admin: settings')
@Controller(`${RouteGroup.Admin}/team`)
export class AdminTeamController {
  constructor(private readonly team: TeamService) {}

  @RequirePermission('settings')
  @Get()
  @ApiOperation({ summary: 'Team members and pending invites, Super admin first, then by name.' })
  @ApiOkResponse({ type: TeamPageDto })
  @ApiErrorResponse(HttpStatus.FORBIDDEN, 'FORBIDDEN: needs the settings permission.')
  async list(@Query() query: TeamQueryDto): Promise<TeamPageDto> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
    const { items, total } = await this.team.list(page, pageSize, query.status);
    return { items, page, pageSize, total };
  }

  @RequirePermission('settings')
  @Post('invites')
  @ApiOperation({ summary: 'Invite someone by email with a role and city access.' })
  @ApiCreatedResponse({ type: TeamMemberDto })
  @ApiErrorResponse(
    HttpStatus.CONFLICT,
    'EMAIL_TAKEN: a member or a pending invite has this email.',
  )
  @ApiErrorResponse(HttpStatus.BAD_REQUEST, 'CITY_NOT_FOUND: a cityIds entry is not a city.')
  @ApiErrorResponse(
    HttpStatus.FORBIDDEN,
    'FORBIDDEN: needs the settings permission. OWNER_ONLY: only an Owner or the Super admin may do this to an Owner.',
  )
  invite(
    @CurrentUser() caller: AdminCaller,
    @Body() body: InviteDto,
    @Meta() meta: RequestMeta,
  ): Promise<TeamMemberDto> {
    return this.team.invite(caller, body, meta);
  }

  @RequirePermission('settings')
  @Post('invites/:id/resend')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Send the invite email again, with a new link.' })
  @ApiNoContentResponse()
  @ApiErrorResponse(HttpStatus.NOT_FOUND, 'NOT_FOUND: no pending invite with this id.')
  @ApiErrorResponse(
    HttpStatus.FORBIDDEN,
    'FORBIDDEN: needs the settings permission. OWNER_ONLY: only an Owner or the Super admin may do this to an Owner.',
  )
  async resendInvite(
    @CurrentUser() caller: AdminCaller,
    @Param() params: IdParamDto,
    @Meta() meta: RequestMeta,
  ): Promise<void> {
    await this.team.resendInvite(caller, params.id, meta);
  }

  @RequirePermission('settings')
  @Post('invites/:id/cancel')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Cancel a pending invite.' })
  @ApiNoContentResponse()
  @ApiErrorResponse(HttpStatus.NOT_FOUND, 'NOT_FOUND: no pending invite with this id.')
  @ApiErrorResponse(
    HttpStatus.FORBIDDEN,
    'FORBIDDEN: needs the settings permission. OWNER_ONLY: only an Owner or the Super admin may do this to an Owner.',
  )
  async cancelInvite(
    @CurrentUser() caller: AdminCaller,
    @Param() params: IdParamDto,
    @Meta() meta: RequestMeta,
  ): Promise<void> {
    await this.team.cancelInvite(caller, params.id, meta);
  }

  @RequirePermission('settings')
  @Patch(':id')
  @ApiOperation({ summary: "Change a member's (or pending invite's) role or city access." })
  @ApiOkResponse({ type: TeamMemberDto })
  @ApiErrorResponse(HttpStatus.NOT_FOUND, 'NOT_FOUND: no member or pending invite with this id.')
  @ApiErrorResponse(
    HttpStatus.CONFLICT,
    'SUPER_ADMIN_LOCKED: the Super admin cannot be changed. LAST_OWNER: the only Owner cannot change role.',
  )
  @ApiErrorResponse(HttpStatus.BAD_REQUEST, 'CITY_NOT_FOUND: a cityIds entry is not a city.')
  @ApiErrorResponse(
    HttpStatus.FORBIDDEN,
    'FORBIDDEN: needs the settings permission. OWNER_ONLY: only an Owner or the Super admin may do this to an Owner.',
  )
  update(
    @CurrentUser() caller: AdminCaller,
    @Param() params: IdParamDto,
    @Body() body: UpdateMemberDto,
    @Meta() meta: RequestMeta,
  ): Promise<TeamMemberDto> {
    return this.team.update(caller, params.id, body, meta);
  }

  @RequirePermission('settings')
  @Post(':id/archive')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a member: archive the account and end their sessions.' })
  @ApiNoContentResponse()
  @ApiErrorResponse(HttpStatus.NOT_FOUND, 'NOT_FOUND: no member with this id.')
  @ApiErrorResponse(
    HttpStatus.CONFLICT,
    'SUPER_ADMIN_LOCKED, LAST_OWNER, CANNOT_ARCHIVE_SELF: this member cannot be removed.',
  )
  @ApiErrorResponse(
    HttpStatus.FORBIDDEN,
    'FORBIDDEN: needs the settings permission. OWNER_ONLY: only an Owner or the Super admin may do this to an Owner.',
  )
  async archive(
    @CurrentUser() caller: AdminCaller,
    @Param() params: IdParamDto,
    @Meta() meta: RequestMeta,
  ): Promise<void> {
    await this.team.archive(caller, params.id, meta);
  }

  @RequirePermission('settings')
  @Post(':id/reset-two-factor')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Make them set up the authenticator again at their next sign-in.' })
  @ApiNoContentResponse()
  @ApiErrorResponse(HttpStatus.NOT_FOUND, 'NOT_FOUND: no member with this id.')
  @ApiErrorResponse(
    HttpStatus.CONFLICT,
    'SUPER_ADMIN_LOCKED: only the seed command resets the Super admin.',
  )
  @ApiErrorResponse(
    HttpStatus.FORBIDDEN,
    'FORBIDDEN: needs the settings permission. OWNER_ONLY: only an Owner or the Super admin may do this to an Owner.',
  )
  async resetTwoFactor(
    @CurrentUser() caller: AdminCaller,
    @Param() params: IdParamDto,
    @Meta() meta: RequestMeta,
  ): Promise<void> {
    await this.team.resetTwoFactor(caller, params.id, meta);
  }
}

/** The permissions matrix in Settings. */
@ApiTags('admin: settings')
@Controller(`${RouteGroup.Admin}/roles`)
export class AdminRolesController {
  constructor(private readonly settings: SettingsService) {}

  @RequirePermission('settings')
  @Get('permissions')
  @ApiOperation({ summary: 'The matrix: each role, each area on or off.' })
  @ApiOkResponse({ type: PermissionMatrixDto })
  @ApiErrorResponse(HttpStatus.FORBIDDEN, 'FORBIDDEN: needs the settings permission.')
  async matrix(): Promise<PermissionMatrixDto> {
    return { roles: await this.settings.matrix() };
  }

  @OwnerOrSuperAdmin()
  @Put('permissions')
  @ApiOperation({ summary: 'Save the whole matrix. Applies to the next request of each person.' })
  @ApiOkResponse({ type: PermissionMatrixDto })
  @ApiErrorResponse(HttpStatus.CONFLICT, 'PERMISSION_LOCKED: owner.settings must stay on.')
  @ApiErrorResponse(HttpStatus.FORBIDDEN, 'FORBIDDEN: only for the Super admin and Owners.')
  async save(
    @CurrentUser() caller: AdminCaller,
    @Body() body: PermissionMatrixDto,
    @Meta() meta: RequestMeta,
  ): Promise<PermissionMatrixDto> {
    return { roles: await this.settings.saveMatrix(caller, body.roles, meta) };
  }
}

/** The Cities card and tab in Settings and the topbar city switcher. */
@ApiTags('admin: settings')
@Controller(`${RouteGroup.Admin}/cities`)
export class AdminCitiesController {
  constructor(private readonly settings: SettingsService) {}

  @AnyAdmin()
  @Get()
  @ApiOperation({ summary: 'Every city, live or planned.' })
  @ApiOkResponse({ type: CityListDto })
  @ApiErrorResponse(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED: no valid token; refresh.')
  async list(): Promise<CityListDto> {
    return { items: await this.settings.cities() };
  }

  @RequirePermission('settings')
  @Post()
  @ApiOperation({ summary: 'Add a city.' })
  @ApiCreatedResponse({ type: CityDto })
  @ApiErrorResponse(HttpStatus.CONFLICT, 'CITY_CODE_TAKEN: another city has this code.')
  @ApiErrorResponse(HttpStatus.FORBIDDEN, 'FORBIDDEN: needs the settings permission.')
  create(
    @CurrentUser() caller: AdminCaller,
    @Body() body: CreateCityDto,
    @Meta() meta: RequestMeta,
  ): Promise<CityDto> {
    return this.settings.createCity(caller, body, meta);
  }

  @RequirePermission('settings')
  @Patch(':id')
  @ApiOperation({ summary: 'Rename a city or change its status.' })
  @ApiOkResponse({ type: CityDto })
  @ApiErrorResponse(HttpStatus.NOT_FOUND, 'NOT_FOUND: no city with this id.')
  @ApiErrorResponse(
    HttpStatus.CONFLICT,
    'LAST_LIVE_CITY: the last live city cannot become planned.',
  )
  @ApiErrorResponse(HttpStatus.FORBIDDEN, 'FORBIDDEN: needs the settings permission.')
  update(
    @CurrentUser() caller: AdminCaller,
    @Param() params: IdParamDto,
    @Body() body: UpdateCityDto,
    @Meta() meta: RequestMeta,
  ): Promise<CityDto> {
    return this.settings.updateCity(caller, params.id, body, meta);
  }
}

/** Admin actions across every module, newest first. No screen yet (route list, question 10). */
@ApiTags('admin: settings')
@Controller(`${RouteGroup.Admin}/audit-log`)
export class AdminAuditLogController {
  constructor(private readonly settings: SettingsService) {}

  @OwnerOrSuperAdmin()
  @Get()
  @ApiOperation({ summary: 'Audit entries, newest first. Super admin and Owners only.' })
  @ApiOkResponse({ type: AuditPageDto })
  @ApiErrorResponse(HttpStatus.FORBIDDEN, 'FORBIDDEN: only the Super admin and Owners.')
  async list(@Query() query: AuditQueryDto): Promise<AuditPageDto> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
    const { items, total } = await this.settings.auditLog(query, page, pageSize);
    return { items, page, pageSize, total };
  }
}
