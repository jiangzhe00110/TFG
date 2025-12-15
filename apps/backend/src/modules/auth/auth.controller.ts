import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshDto } from './dto/refresh.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  async register(@Body() dto: RegisterDto) {
    return this.auth.register({ email: dto.email, name: dto.name, role: dto.role, password: dto.password });
  }

  @Post('login')
  async login(@Body() dto: LoginDto) {
    return this.auth.login({ email: dto.email, password: dto.password });
  }

  @Post('refresh')
  async refresh(@Body() _dto: RefreshDto) {
    const user = {
      id: 'u_refresh',
      email: 'refresh@example.com',
      name: 'Refresh',
      role: 'STUDENT',
    };
    return this.auth.issueTokens(user);
  }
}
