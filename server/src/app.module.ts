import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { CacheModule } from '@nestjs/cache-manager';
import { TerminusModule } from '@nestjs/terminus';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { PrismaModule } from './prisma/prisma.module';

import { LoggerMiddleware } from './common/middleware/logger.middleware';
import { HealthController } from './common/controllers/health.controller';

import { ThrottlerExceptionFilter } from './common/filters/throttler-exception.filter';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

import { AuthModule } from './auth/auth.module';
import { CommonModule } from './common/common.module';
import { AdminModule } from './admin/admin.module';
import { CustomerModule } from './customer/customer.module';
import { ShopModule } from './shop/shop.module';

import configuration from './config/configuration';
import { envValidationSchema } from './config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validationSchema: envValidationSchema,
      validationOptions: {
        allowUnknown: true,
        abortEarly: true,
      },
    }),

    // In-memory TTL cache for public read-heavy storefront endpoints (no Redis/external store).
    CacheModule.register({
      isGlobal: true,
      ttl: 30_000, // default 30s; overridden per-route via @CacheTTL()
    }),

    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 1000,
        ignoreUserAgents: [],
        skipIf: (context) => {
          const request = context.switchToHttp().getRequest();
          const ip = request.ip || request.connection.remoteAddress;

          return (
            ip === '127.0.0.1' ||
            ip === '::1' ||
            ip === '::ffff:127.0.0.1'
          );
        },
      },
    ]),

    PrismaModule,
    TerminusModule,
    AuthModule,
    CommonModule,
    AdminModule,
    CustomerModule,
    ShopModule,
  ],

  controllers: [AppController, HealthController],

  providers: [
    AppService,

    ThrottlerExceptionFilter,
    AllExceptionsFilter,

    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes('*');
  }
}