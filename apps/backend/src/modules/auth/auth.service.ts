import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(private readonly jwt: JwtService, private readonly prisma: PrismaService) {}

  issueTokens(user: { id: string; email: string; name: string; role: string }) {
    const payload = { sub: user.id, email: user.email, role: user.role, name: user.name };
    const accessToken = this.jwt.sign(payload, { expiresIn: '15m' });
    const refreshToken = this.jwt.sign({ sub: user.id }, { expiresIn: '7d' });
    return { accessToken, refreshToken };
  }
  async register(data: { email: string; name: string; role: string; password: string }) {
    const hash = bcrypt.hashSync(data.password, 10);
    const user = await this.prisma.user.upsert({
      where: { email: data.email },
      update: { name: data.name, role: data.role as any, passwordHash: hash },
      create: { email: data.email, name: data.name, role: data.role as any, passwordHash: hash },
    });
    return this.issueTokens({ id: user.id, email: user.email, name: user.name, role: user.role });
  }
  async login(data: { email: string; password: string }) {
    const user = await this.prisma.user.findUnique({ where: { email: data.email } });
    if (!user || !user.passwordHash || !bcrypt.compareSync(data.password, user.passwordHash)) {
      throw new UnauthorizedException('Credenciales inválidas');
    }
    return this.issueTokens({ id: user.id, email: user.email, name: user.name, role: user.role });
  }
}
