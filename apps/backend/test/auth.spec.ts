import { Test } from '@nestjs/testing';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from '../src/modules/auth/auth.service';

describe('AuthService', () => {
  it('should issue access and refresh tokens', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [JwtModule.register({ secret: 'test-secret', signOptions: { expiresIn: '1h' } })],
      providers: [AuthService],
    }).compile();

    const svc = moduleRef.get(AuthService);
    const tokens = svc.issueTokens({ id: 'u1', email: 'u@example.com', name: 'U', role: 'STUDENT' });
    expect(tokens.accessToken).toBeDefined();
    expect(tokens.refreshToken).toBeDefined();
  });
});

