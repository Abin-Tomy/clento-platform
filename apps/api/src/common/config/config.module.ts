import { Global, Module } from '@nestjs/common';
import { loadConfig } from './config.js';

/** Injection token for the checked settings (AppConfig). */
export const APP_CONFIG = Symbol('APP_CONFIG');

/** Loads the settings once from the environment and makes them available everywhere. */
@Global()
@Module({
  providers: [{ provide: APP_CONFIG, useFactory: () => loadConfig(process.env) }],
  exports: [APP_CONFIG],
})
export class ConfigModule {}
