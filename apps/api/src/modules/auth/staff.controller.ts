import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { StaffCaller } from '../../common/auth/auth.types.js';
import { CurrentUser, Public, SignedIn } from '../../common/auth/decorators.js';
import { Meta, type RequestMeta } from '../../common/http/request-meta.js';
import { RouteGroup } from '../../common/http/route-groups.js';
import { ApiErrorResponse } from '../../common/openapi/error-schema.js';
import { AccountService } from './account.service.js';
import { OtpSendDto, OtpVerifyDto, RefreshDto } from './dto/requests.dto.js';
import { OtpSentDto, StaffMeDto, TokenPairDto } from './dto/responses.dto.js';
import { OtpService } from './otp.service.js';
import { SessionService } from './session.service.js';

/** Sign-in and the signed-in staff user, for the staff app (docs/routes/login-and-roles.md). */
@ApiTags('staff: sign-in')
@Controller(RouteGroup.Staff)
export class StaffAuthController {
  constructor(
    private readonly otp: OtpService,
    private readonly sessions: SessionService,
    private readonly account: AccountService,
  ) {}

  @Public()
  @Post('auth/otp')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Send a sign-in code, to active staff only. Answers the same for any number.',
  })
  @ApiAcceptedResponse({ type: OtpSentDto })
  @ApiErrorResponse(
    HttpStatus.TOO_MANY_REQUESTS,
    'OTP_RATE_LIMITED: too many codes; see Retry-After.',
  )
  @ApiErrorResponse(HttpStatus.SERVICE_UNAVAILABLE, 'OTP_UNAVAILABLE: codes cannot be sent now.')
  sendOtp(@Body() body: OtpSendDto, @Meta() meta: RequestMeta): Promise<OtpSentDto> {
    return this.otp.send('staff', body.phone, meta);
  }

  @Public()
  @Post('auth/otp/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Check the code and sign in. Never creates an account.' })
  @ApiOkResponse({ type: TokenPairDto })
  @ApiErrorResponse(
    HttpStatus.UNAUTHORIZED,
    'OTP_INVALID: wrong code, or not an active staff number. OTP_EXPIRED: older than 5 minutes or used.',
  )
  @ApiErrorResponse(
    HttpStatus.TOO_MANY_REQUESTS,
    'OTP_RATE_LIMITED: five attempts used; ask for a new code.',
  )
  @ApiErrorResponse(HttpStatus.SERVICE_UNAVAILABLE, 'OTP_UNAVAILABLE: sign-in is unavailable now.')
  async verifyOtp(@Body() body: OtpVerifyDto, @Meta() meta: RequestMeta): Promise<TokenPairDto> {
    const { isNewUser: _isNewUser, ...tokens } = await this.otp.verify(
      'staff',
      body.phone,
      body.code,
      meta,
    );
    return tokens;
  }

  @Public()
  @Post('auth/refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'A new token pair from a refresh token. The old refresh token stops working.',
  })
  @ApiOkResponse({ type: TokenPairDto })
  @ApiErrorResponse(HttpStatus.UNAUTHORIZED, 'REFRESH_INVALID: sign in again.')
  refresh(@Body() body: RefreshDto): Promise<TokenPairDto> {
    return this.sessions.refresh('staff', body.refreshToken);
  }

  @SignedIn()
  @Post('auth/logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'End this session.' })
  @ApiNoContentResponse()
  @ApiErrorResponse(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED: no valid token.')
  async logout(@CurrentUser() caller: StaffCaller): Promise<void> {
    await this.sessions.revoke(caller.sessionId, 'logout');
  }

  @SignedIn()
  @Get('me')
  @ApiOperation({ summary: 'The signed-in staff user.' })
  @ApiOkResponse({ type: StaffMeDto })
  @ApiErrorResponse(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED: no valid token; refresh.')
  async me(@CurrentUser() caller: StaffCaller): Promise<StaffMeDto> {
    const user = await this.account.user(caller);
    return { id: user.id, phone: user.phone ?? '', name: user.name, cityId: user.cityId };
  }
}
