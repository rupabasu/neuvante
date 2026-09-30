import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest(err, user, info, context: ExecutionContext) {
    // If user is valid, passport returns the user object.
    // If not, return null instead of throwing an UnauthorizedException.
    return user || null;
  }
}
