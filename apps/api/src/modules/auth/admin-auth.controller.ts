import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AdminCaller } from '../../common/auth/auth.types.js';
import { AnyAdmin, CurrentUser, Public } from '../../common/auth/decorators.js';
import { ApiError } from '../../common/errors/api-error.js';
import { Meta, type RequestMeta } from '../../common/http/request-meta.js';
import { RouteGroup } from '../../common/http/route-groups.js';
import { ApiErrorResponse } from '../../common/openapi/error-schema.js';
import { AdminSignInService } from './admin-sign-in.service.js';
import {
  AcceptInviteDto,
  AdminLoginDto,
  AdminTotpDto,
  ChallengeDto,
  InviteTokenParamDto,
  PasswordResetConfirmDto,
  PasswordResetRequestDto,
  RefreshDto,
  TotpConfirmDto,
} from './dto/requests.dto.js';
import {
  ChallengeStartDto,
  InviteInfoDto,
  TokenPairDto,
  TotpConfirmedDto,
  TotpSetupDto,
} from './dto/responses.dto.js';
import { InviteService } from './invite.service.js';
import { PasswordResetService } from './password-reset.service.js';
import { SessionService } from './session.service.js';

/**
 * Admin sign-in, invites and password reset, for the dashboard (docs/routes/login-and-roles.md,
 * Admin sign-in). Two steps: email and password, then the authenticator.
 */
@ApiTags('admin: sign-in')
@Controller(`${RouteGroup.Admin}/auth`)
export class AdminAuthController {
  constructor(
    private readonly signIn: AdminSignInService,
    private readonly invites: InviteService,
    private readonly resets: PasswordResetService,
    private readonly sessions: SessionService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Check email and password; start the authenticator step.' })
  @ApiOkResponse({ type: ChallengeStartDto })
  @ApiErrorResponse(HttpStatus.UNAUTHORIZED, 'INVALID_CREDENTIALS: wrong email or password.')
  @ApiErrorResponse(HttpStatus.FORBIDDEN, 'ACCOUNT_DISABLED: the account is disabled.')
  @ApiErrorResponse(
    HttpStatus.TOO_MANY_REQUESTS,
    'SIGN_IN_LOCKED: too many failures; see Retry-After.',
  )
  login(@Body() body: AdminLoginDto, @Meta() meta: RequestMeta): Promise<ChallengeStartDto> {
    return this.signIn.login(body.email, body.password, body.remember ?? false, meta);
  }

  @Public()
  @Post('totp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Finish sign-in with an authenticator code or a recovery code.' })
  @ApiOkResponse({ type: TokenPairDto })
  @ApiErrorResponse(
    HttpStatus.UNAUTHORIZED,
    'TOTP_INVALID: wrong code. CHALLENGE_INVALID: expired or used; start again.',
  )
  @ApiErrorResponse(HttpStatus.FORBIDDEN, 'ACCOUNT_DISABLED: the account is disabled.')
  @ApiErrorResponse(
    HttpStatus.TOO_MANY_REQUESTS,
    'SIGN_IN_LOCKED: too many attempts; see Retry-After.',
  )
  totp(@Body() body: AdminTotpDto, @Meta() meta: RequestMeta): Promise<TokenPairDto> {
    if ((body.code === undefined) === (body.recoveryCode === undefined)) {
      throw new ApiError(
        HttpStatus.BAD_REQUEST,
        'VALIDATION_FAILED',
        'Some fields are missing or not valid.',
        [{ field: 'code', message: 'Send the authenticator code or a recovery code.' }],
      );
    }
    return this.signIn.verifyTotp(body.challengeToken, body, meta);
  }

  @Public()
  @Post('totp/setup')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get a new authenticator secret (first sign-in, or after a reset).' })
  @ApiOkResponse({ type: TotpSetupDto })
  @ApiErrorResponse(HttpStatus.UNAUTHORIZED, 'CHALLENGE_INVALID: expired or used; start again.')
  setupTotp(@Body() body: ChallengeDto): Promise<TotpSetupDto> {
    return this.signIn.setupTotp(body.challengeToken);
  }

  @Public()
  @Post('totp/setup/confirm')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Confirm the authenticator with its first code; sign in; get recovery codes.',
  })
  @ApiOkResponse({ type: TotpConfirmedDto })
  @ApiErrorResponse(
    HttpStatus.UNAUTHORIZED,
    'TOTP_INVALID: wrong code. CHALLENGE_INVALID: expired or used.',
  )
  @ApiErrorResponse(
    HttpStatus.TOO_MANY_REQUESTS,
    'SIGN_IN_LOCKED: too many attempts; see Retry-After.',
  )
  confirmTotp(@Body() body: TotpConfirmDto, @Meta() meta: RequestMeta): Promise<TotpConfirmedDto> {
    return this.signIn.confirmTotp(body.challengeToken, body.code, meta);
  }

  @Public()
  @Get('invites/:token')
  @ApiOperation({ summary: 'Show an invite: email, role, who sent it.' })
  @ApiOkResponse({ type: InviteInfoDto })
  @ApiErrorResponse(HttpStatus.NOT_FOUND, 'INVITE_INVALID: unknown, expired, used or cancelled.')
  showInvite(@Param() params: InviteTokenParamDto): Promise<InviteInfoDto> {
    return this.invites.show(params.token);
  }

  @Public()
  @Post('invites/:token/accept')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Set name and password; continue to authenticator set-up.' })
  @ApiOkResponse({ type: ChallengeStartDto })
  @ApiErrorResponse(HttpStatus.NOT_FOUND, 'INVITE_INVALID: unknown, expired, used or cancelled.')
  @ApiErrorResponse(HttpStatus.BAD_REQUEST, 'PASSWORD_TOO_WEAK: too short, too long or too common.')
  acceptInvite(
    @Param() params: InviteTokenParamDto,
    @Body() body: AcceptInviteDto,
    @Meta() meta: RequestMeta,
  ): Promise<ChallengeStartDto> {
    return this.invites.accept(params.token, body.name, body.password, meta);
  }

  @Public()
  @Post('password-reset')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Email a reset link. Answers the same whether or not the email is known.',
  })
  @ApiAcceptedResponse()
  @ApiErrorResponse(HttpStatus.TOO_MANY_REQUESTS, 'RESET_RATE_LIMITED: too many reset emails.')
  async requestReset(@Body() body: PasswordResetRequestDto): Promise<void> {
    await this.resets.request(body.email);
  }

  @Public()
  @Post('password-reset/confirm')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Set a new password from the link. Ends every session of that person.' })
  @ApiNoContentResponse()
  @ApiErrorResponse(HttpStatus.NOT_FOUND, 'RESET_INVALID: unknown, expired or used link.')
  @ApiErrorResponse(HttpStatus.BAD_REQUEST, 'PASSWORD_TOO_WEAK: too short, too long or too common.')
  async confirmReset(
    @Body() body: PasswordResetConfirmDto,
    @Meta() meta: RequestMeta,
  ): Promise<void> {
    await this.resets.confirm(body.token, body.password, meta);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'A new token pair from a refresh token. The old refresh token stops working.',
  })
  @ApiOkResponse({ type: TokenPairDto })
  @ApiErrorResponse(HttpStatus.UNAUTHORIZED, 'REFRESH_INVALID: sign in again.')
  refresh(@Body() body: RefreshDto): Promise<TokenPairDto> {
    return this.sessions.refresh('admin', body.refreshToken);
  }

  @AnyAdmin()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'End this session.' })
  @ApiNoContentResponse()
  @ApiErrorResponse(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED: no valid token.')
  async logout(@CurrentUser() caller: AdminCaller): Promise<void> {
    await this.sessions.revoke(caller.sessionId, 'logout');
  }
}
