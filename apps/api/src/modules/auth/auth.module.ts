import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from '../../common/auth/auth.guard.js';
import { Authenticator } from '../../common/auth/authenticator.js';
import { APP_CONFIG } from '../../common/config/config.module.js';
import type { AppConfig } from '../../common/config/config.js';
import { AccountService } from './account.service.js';
import { AdminAuthController } from './admin-auth.controller.js';
import {
  AdminAuditLogController,
  AdminCitiesController,
  AdminMeController,
  AdminRolesController,
  AdminTeamController,
} from './admin-settings.controller.js';
import { AdminSignInService } from './admin-sign-in.service.js';
import { AuditService } from './audit.service.js';
import { AuthAuthenticator } from './auth.authenticator.js';
import { AUTH_SHARED_PROVIDERS } from './auth.providers.js';
import { AuthService } from './auth.service.js';
import { SecretBox } from './crypto/secret-box.js';
import { CustomerAuthController } from './customer.controller.js';
import { InviteService } from './invite.service.js';
import { OtpService } from './otp.service.js';
import { PasswordResetService } from './password-reset.service.js';
import { PermissionsService } from './permissions.service.js';
import { FakeSmsSender, SmsSender } from './senders/senders.js';
import { SessionService } from './session.service.js';
import { SettingsService } from './settings.service.js';
import { StaffAuthController } from './staff.controller.js';
import { TeamService } from './team.service.js';
import { AuthCache, RedisAuthCache } from './store/auth-cache.js';
import { TokenService } from './token.service.js';

/**
 * Login and roles (docs/routes/login-and-roles.md): sign-in for all three apps, sessions, the
 * global AuthGuard, role permissions, cities and the audit log. The worker side, which sends the
 * emails, is AuthWorkerModule.
 *
 * Global so every module can inject AuthService and AuditService without importing this module.
 */
@Global()
@Module({
  controllers: [
    CustomerAuthController,
    StaffAuthController,
    AdminAuthController,
    AdminMeController,
    AdminTeamController,
    AdminRolesController,
    AdminCitiesController,
    AdminAuditLogController,
  ],
  providers: [
    ...AUTH_SHARED_PROVIDERS,
    { provide: AuthCache, useClass: RedisAuthCache },
    {
      provide: SecretBox,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => new SecretBox(config.auth.totpEncryptionKey),
    },
    // Only `fake` until the DLT registration (config refuses it in production).
    { provide: SmsSender, useClass: FakeSmsSender },
    { provide: Authenticator, useClass: AuthAuthenticator },
    { provide: APP_GUARD, useClass: AuthGuard },
    TokenService,
    SessionService,
    PermissionsService,
    OtpService,
    AdminSignInService,
    AccountService,
    InviteService,
    PasswordResetService,
    TeamService,
    SettingsService,
    AuditService,
    AuthService,
  ],
  exports: [AuthService, AuditService],
})
export class AuthModule {}
