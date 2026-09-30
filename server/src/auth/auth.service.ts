import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  // Register a new user with hashed password
  async register(registerDto: RegisterDto) {
    const { name, email, password } = registerDto;

    // Check if user already exists
    const userExists = await this.prisma.user.findUnique({
      where: { email },
    });

    if (userExists) {
      throw new ConflictException('User with this email already exists');
    }

    // Hash the password
    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(password, salt);

    try {
      const user = await this.prisma.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
        },
      });

      // Remove password from returned object
      const { password: _, ...result } = user;
      return result;
    } catch (error) {
      throw new InternalServerErrorException('Error creating user');
    }
  }

  // Authenticate user and return access and refresh tokens
  async login(loginDto: LoginDto) {
    const { email, password, rememberMe = true } = loginDto;

    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.is_active) {
      throw new UnauthorizedException('Account is inactive');
    }

    // Generate tokens with extended expiry if rememberMe is enabled
    const tokens = await this.getTokens(
      user.id,
      user.email,
      user.role,
      rememberMe,
    );

    // Update last login
    await this.prisma.user.update({
      where: { id: user.id },
      data: { last_login: new Date() },
    });

    // Save refresh token to database
    await this.updateRefreshToken(
      user.id,
      tokens.refreshToken,
      rememberMe ? 30 : 7,
    );

    const { password: _, ...userWithoutPassword } = user;

    return {
      user: userWithoutPassword,
      tokens,
    };
  }

  // Revoke all refresh tokens for a user
  async logout(userId: string) {
    await this.prisma.refreshToken.deleteMany({
      where: { user_id: userId },
    });
  }

  // Issue new tokens using a valid refresh token
  async refreshTokens(userId: string, refreshToken: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.is_active) {
      throw new UnauthorizedException('Access Denied');
    }

    // Find the refresh token in the database
    const tokenRecord = await this.prisma.refreshToken.findUnique({
      where: { token: refreshToken },
    });

    if (!tokenRecord || tokenRecord.expires_at < new Date()) {
      throw new UnauthorizedException('Refresh token invalid or expired');
    }

    const tokens = await this.getTokens(user.id, user.email, user.role, true);
    await this.updateRefreshToken(user.id, tokens.refreshToken, 30);

    return tokens;
  }

  // Store or update refresh token in the database
  private async updateRefreshToken(
    userId: string,
    refreshToken: string,
    daysValid = 30,
  ) {
    // Set expiry
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + daysValid);

    // In a real app, you might want to handle rotation or limit number of tokens
    await this.prisma.refreshToken.upsert({
      where: { token: refreshToken }, // Note: token should be unique in DB
      update: {
        token: refreshToken,
        expires_at: expiresAt,
      },
      create: {
        user_id: userId,
        token: refreshToken,
        expires_at: expiresAt,
      },
    });

    // Cleanup old tokens (optional but recommended)
    await this.prisma.refreshToken.deleteMany({
      where: {
        user_id: userId,
        expires_at: { lt: new Date() },
      },
    });
  }

  // Generate a pair of JWT access and refresh tokens
  private async getTokens(
    userId: string,
    email: string,
    role: string,
    rememberMe = true,
  ) {
    const payload = {
      sub: userId,
      email,
      role,
    };

    const accessExpiry = rememberMe
      ? '30d'
      : this.configService.get('jwt.expiresIn') || '1d';
    const refreshExpiry = rememberMe
      ? '30d'
      : this.configService.get('jwt.refreshExpiresIn') || '7d';

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.get('jwt.secret'),
        expiresIn: accessExpiry,
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.get('jwt.refreshSecret'),
        expiresIn: refreshExpiry,
      }),
    ]);

    return {
      accessToken,
      refreshToken,
    };
  }

  async getUserById(id: string) {
    if (!id) return null;
    const user = await this.prisma.user.findUnique({
      where: { id },
    });
    if (!user) return null;
    const { password, ...result } = user;
    return result;
  }
}
