import { describe, it, expect } from 'vitest';
import { roleLabel } from './i18n';

describe('i18n roleLabel', () => {
  it('should return Spanish labels', () => {
    expect(roleLabel('STUDENT')).toBe('Estudiante');
    expect(roleLabel('SUPERVISOR')).toBe('Director');
    expect(roleLabel('ADMIN')).toBe('Administrador');
  });
});

