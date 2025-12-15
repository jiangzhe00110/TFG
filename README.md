# Sistema de Gestión de Tesis (Monorepo)

Monorepo con frontend, backend e infraestructura:
- Frontend: Next.js 14 + TypeScript + App Router + Ant Design + ECharts
- Backend: NestJS + TypeScript + Prisma (PostgreSQL) + RBAC (Estudiante/Director/Administrador)
- Flujo: Máquina de estados (Solicitud/Propuesta/Intermedia/Revisión/Defensa/Archivado), interfaz para Flowable/Camunda
- Almacenamiento: MinIO (compatible S3) para informes y tesis por etapas; metadatos en BD
- Colas y notificaciones: BullMQ + Redis; correo (SMTP) y mensaje interno; recordatorios con Cron
- Búsqueda: PostgreSQL tsvector; capa para futuro OpenSearch
- Autenticación: JWT + Refresh Token; interruptor para Keycloak/OIDC (reservado)
- Despliegue: Docker Compose (postgres, minio, redis, backend, frontend, nginx)
- Calidad: ESLint + Prettier, Husky + lint-staged, Jest/Vitest
- Documentación: OpenAPI 3 (exportado en `/api/openapi.json`); SDK en frontend (pendiente)

## Requisitos
- Node.js 20+ (recomendado 22/24 LTS)
- pnpm (Corepack)

## Inicio rápido (Desarrollo local)
```bash
corepack enable
corepack prepare pnpm@9.12.3 --activate
pnpm -w install

# Levantar frontend (Next dev) y backend (Nest watch) en paralelo
pnpm -w dev

# Lint y formato
pnpm -w lint
pnpm -w format
```

Producción local (sin Docker):
```bash
pnpm -w build
pnpm -w start
```

## Base de datos y Prisma
- Variables en `apps/backend/.env.example` (copiar a `.env`).
- Migraciones y seed:
```bash
pnpm run migrate   # prisma migrate deploy (requiere DATABASE_URL)
pnpm run seed      # prisma db seed
```

### Variables de entorno principales (backend)
```env
# PostgreSQL
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/thesis?schema=public"

# JWT
JWT_SECRET="dev-secret"

# Redis (BullMQ)
REDIS_URL="redis://localhost:6379"

# SMTP (notificaciones por correo)
SMTP_HOST="localhost"
SMTP_PORT=1025
SMTP_USER=""
SMTP_PASS=""
SMTP_SECURE=false
NOTIFY_FROM="no-reply@tesis.local"

# MinIO (S3 compatible)
MINIO_ENDPOINT="127.0.0.1"
MINIO_PORT=9000
MINIO_ACCESS_KEY="minioadmin"
MINIO_SECRET_KEY="minioadmin"
MINIO_BUCKET="thesis"
```

Frontend:
```env
NEXT_PUBLIC_API_BASE="http://127.0.0.1:3001/api"  # o http://127.0.0.1:8080/api detrás de Nginx
```

## Docker Compose (todo en uno)
```bash
pnpm run compose:up   # levanta postgres, redis, minio, backend, frontend, nginx
# Frontend: http://127.0.0.1:8080
# Backend OpenAPI: http://127.0.0.1:8080/api/openapi.json
pnpm run compose:down
```

Credenciales MinIO por defecto: `minioadmin/minioadmin` (panel: http://127.0.0.1:9090)

## Estado actual
- Frontend en español: Inicio/Inicio de sesión/Registro/Temas/Panel/Detalle de tesis
- Backend: módulos esqueleto, Swagger/OpenAPI, colas (BullMQ) y Cron (si hay Redis)
- Flujo de subida MinIO con URLs prefirmadas (requiere MinIO)

### Cuentas de ejemplo (seed)
El script de seed crea usuarios de ejemplo en la base de datos:
- Director: `supervisor@example.com`
- Estudiante: `student1@example.com`, `student2@example.com`
- Administrador: `admin@example.com`

Nota: La autenticación actual es de demostración (endpoint emite tokens sin validar contra BD). Más adelante se conectará a Prisma con hash de contraseña y roles RBAC.

## Licencia
MIT. Ver `LICENSE`.
