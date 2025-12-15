export type Role = 'STUDENT' | 'SUPERVISOR' | 'ADMIN';

export function roleLabel(role: Role): string {
  switch (role) {
    case 'STUDENT':
      return 'Estudiante';
    case 'SUPERVISOR':
      return 'Director';
    case 'ADMIN':
      return 'Administrador';
    default:
      return String(role);
  }
}

