import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { Request, Response } from 'express';

@Catch(ThrottlerException)
export class ThrottlerExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ThrottlerExceptionFilter.name);

  catch(exception: ThrottlerException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();

    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    this.logger.warn(
      `Rate limit exceeded: [${request.method}] ${request.originalUrl} from IP ${request.ip}`,
    );

    response.status(HttpStatus.TOO_MANY_REQUESTS).json({
      statusCode: 429,
      success: false,
      message: 'Rate limit exceeded. Please try again later.',
    });
  }
}