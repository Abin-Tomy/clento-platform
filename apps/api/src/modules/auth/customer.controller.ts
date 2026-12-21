import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Post } from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { CustomerCaller } from '../../common/auth/auth.types.js';
import { CurrentUser, Public, SignedIn } from '../../common/auth/decorators.js';
import { Meta, type RequestMeta } from '../../common/http/request-meta.js';
import { RouteGroup } from '../../common/http/route-groups.js';
import { ApiErrorResponse } from '../../common/openapi/error-schema.js';
import { AccountService } from './account.service.js';
import { OtpSendDto, OtpVerifyDto, RefreshDto, UpdateCustomerMeDto } from './dto/requests.dto.js';
import {
  CityListDto,
  CustomerMeDto,
  CustomerSignInDto,
  OtpSentDto,
  TokenPairDto,
} from './dto/responses.dto.js';
import { OtpService } from './otp.service.js';
import { SessionService } from './session.service.js';
import { SettingsService } from './settings.service.js';
import type { User } from './store/auth.repo.js';

const customerMe = (user: User): CustomerMeDto => ({
  id: user.id,
  phone: user.phone ?? '',
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
});

/** Sign-in and the signed-in customer, for the customer app (docs/routes/login-and-roles.md). */
@ApiTags('customer: sign-in')
@Controller(RouteGroup.Customer)
export class CustomerAuthController {
  constructor(
    private readonly otp: OtpService,
    private readonly sessions: SessionService,
    private readonly account: AccountService,
    private readonly settings: SettingsService,
  ) {}

  @Public()
  @Post('auth/otp')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Send a sign-in code by SMS.' })
  @ApiAcceptedResponse({ type: OtpSentDto })
  @ApiErrorResponse(
    HttpStatus.TOO_MANY_REQUESTS,
    'OTP_RATE_LIMITED: too many codes; see Retry-After.',
  )
  @ApiErrorResponse(HttpStatus.SERVICE_UNAVAILABLE, 'OTP_UNAVAILABLE: codes cannot be sent now.')
  sendOtp(@Body() body: OtpSendDto, @Meta() meta: RequestMeta): Promise<OtpSentDto> {
    return this.otp.send('customer', body.phone, meta);
  }

  @Public()
  @Post('auth/otp/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Check the code and sign in; the first sign-in creates the account.' })
  @ApiOkResponse({ type: CustomerSignInDto })
  @ApiErrorResponse(
    HttpStatus.UNAUTHORIZED,
    'OTP_INVALID: wrong code. OTP_EXPIRED: older than 5 minutes or used.',
  )
  @ApiErrorResponse(HttpStatus.FORBIDDEN, 'ACCOUNT_DISABLED: the account is disabled.')
  @ApiErrorResponse(
    HttpStatus.TOO_MANY_REQUESTS,
    'OTP_RATE_LIMITED: five attempts used; ask for a new code.',
  )
  @ApiErrorResponse(HttpStatus.SERVICE_UNAVAILABLE, 'OTP_UNAVAILABLE: sign-in is unavailable now.')
  verifyOtp(@Body() body: OtpVerifyDto, @Meta() meta: RequestMeta): Promise<CustomerSignInDto> {
    return this.otp.verify('customer', body.phone, body.code, meta);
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
    return this.sessions.refresh('customer', body.refreshToken);
  }

  @SignedIn()
  @Post('auth/logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'End this session.' })
  @ApiNoContentResponse()
  @ApiErrorResponse(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED: no valid token.')
  async logout(@CurrentUser() caller: CustomerCaller): Promise<void> {
    await this.sessions.revoke(caller.sessionId, 'logout');
  }

  @SignedIn()
  @Get('me')
  @ApiOperation({ summary: 'The signed-in customer.' })
  @ApiOkResponse({ type: CustomerMeDto })
  @ApiErrorResponse(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED: no valid token; refresh.')
  async me(@CurrentUser() caller: CustomerCaller): Promise<CustomerMeDto> {
    return customerMe(await this.account.user(caller));
  }

  @SignedIn()
  @Patch('me')
  @ApiOperation({ summary: 'Change their name or email.' })
  @ApiOkResponse({ type: CustomerMeDto })
  @ApiErrorResponse(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED: no valid token; refresh.')
  async updateMe(
    @CurrentUser() caller: CustomerCaller,
    @Body() body: UpdateCustomerMeDto,
  ): Promise<CustomerMeDto> {
    return customerMe(await this.account.updateCustomer(caller, body));
  }

  @SignedIn()
  @Get('cities')
  @ApiOperation({ summary: "Live cities, for choosing an address's city." })
  @ApiOkResponse({ type: CityListDto })
  @ApiErrorResponse(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED: no valid token; refresh.')
  async cities(): Promise<CityListDto> {
    return { items: await this.settings.cities(true) };
  }
}
