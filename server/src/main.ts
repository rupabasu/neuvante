import {
  ValidationPipe,
  Logger,
  ClassSerializerInterceptor,
} from '@nestjs/common';
import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ThrottlerExceptionFilter } from './common/filters/throttler-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import express from 'express';
import { join } from 'path';
import { ExpressAdapter } from '@nestjs/platform-express';

const server = express();
let isAppInitialized = false;

export async function bootstrap() {
  if (isAppInitialized) {
    return server;
  }

  const app = await NestFactory.create(AppModule, new ExpressAdapter(server));
  app.use(cookieParser());
  app.use(compression());

  const configService = app.get(ConfigService);
  const apiPrefix = configService.get<string>('apiPrefix') || 'api';

  // Serve local uploads folder statically
  app.use('/uploads', express.static(join(process.cwd(), 'uploads')));

  // Set Global API Prefix, excluding root health check '/'
  app.setGlobalPrefix(apiPrefix, {
    exclude: ['/'],
  });

  // Security
  app.use(
    helmet({
      crossOriginResourcePolicy: false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    }),
  );

  app.enableCors({
    origin: [
      'https://neuvanteapa.com',
      'https://www.neuvanteapa.com',
      'https://neuvante.vercel.app',
      'https://perfume-kappa-puce.vercel.app',
      'https://perfume-neyamats-projects.vercel.app',
      'https://perfume-git-main-neyamats-projects.vercel.app',
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:5173',
      'http://localhost:8000',
    ],
    credentials: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type, Accept, Authorization',
  });

  // Global Logic
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(
    app.get(ThrottlerExceptionFilter),
    app.get(AllExceptionsFilter),
  );

  app.useGlobalInterceptors(
    new ResponseInterceptor(),
    new ClassSerializerInterceptor(app.get(Reflector)),
  );

  // Swagger Documentation - Only show in non-production environments
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('NeuvanteAPI')
      .setDescription('Professional backend for Neuvanteapplication')
      .setVersion('1.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document, {
      swaggerOptions: {
        persistAuthorization: true,
      },
      customSiteTitle: 'NeuvanteAPI Documentation',
    });
  }

  await app.init();
  isAppInitialized = true;
  return server;
}

// Local server startup: listen on port if not in Vercel serverless environment
if (!process.env.VERCEL) {
  const logger = new Logger('Bootstrap');
  const port = process.env.PORT ?? 8000;
  bootstrap().then(() => {
    server.listen(port, () => {
      logger.log(`🚀 Server is running on: http://localhost:${port}`);
      logger.log(
        `📜 Documentation available at: http://localhost:${port}/docs`,
      );
    });
  });
}

// Export default serverless handler for Vercel
export default async function handler(req: any, res: any) {
  await bootstrap();
  server(req, res);
}
