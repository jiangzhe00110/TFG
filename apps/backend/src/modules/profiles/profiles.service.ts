import { Injectable, NotFoundException } from '@nestjs/common';
import { Client } from 'minio';
import type { Express } from 'express';
import { PrismaService } from '../../prisma.service';
import { Role } from '@prisma/client';

@Injectable()
export class ProfilesService {
  private readonly minio: Client;
  private readonly bucket: string;
  private readonly publicBase?: URL;
  private bucketReady: Promise<void> | null = null;

  constructor(private readonly prisma: PrismaService) {
    const accessKey = process.env.MINIO_ACCESS_KEY || 'minioadmin';
    const secretKey = process.env.MINIO_SECRET_KEY || 'minioadmin';
    const internalEndPoint = process.env.MINIO_ENDPOINT || 'minio';
    const internalPort = Number(process.env.MINIO_PORT || 9000);

    this.minio = new Client({
      endPoint: internalEndPoint,
      port: internalPort,
      useSSL: false,
      accessKey,
      secretKey,
    });
    this.bucket = process.env.MINIO_BUCKET || 'thesis';

    const publicUrl = process.env.MINIO_PUBLIC_URL;
    if (publicUrl) {
      try {
        this.publicBase = new URL(publicUrl);
      } catch (err) {
        console.warn(
          '[ProfilesService] Invalid MINIO_PUBLIC_URL, presigned URLs will use internal host:',
          publicUrl,
          err,
        );
      }
    }
  }

  private rewriteToPublic(url: string) {
    if (!this.publicBase) return url;
    try {
      const signed = new URL(url);
      signed.protocol = this.publicBase.protocol;
      signed.hostname = this.publicBase.hostname;
      signed.port = this.publicBase.port;
      return signed.toString();
    } catch {
      return url;
    }
  }

  private stringifyList(values?: string[] | null) {
    if (!values || values.length === 0) return '';
    return values.join(', ');
  }

  private parseList(input: any): string[] {
    if (Array.isArray(input)) {
      return input.map((item) => `${item}`.trim()).filter(Boolean);
    }
    if (typeof input === 'string') {
      return input
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean);
    }
    return [];
  }

  async get(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: id },
      include: {
        studentProfile: true,
        supervisorProfile: true,
        adminProfile: true,
      },
    });
    if (!user) {
      return { id, role: Role.STUDENT };
    }

    const base: Record<string, any> = {
      id: user.email,
      role: user.role,
      name: user.name,
    };

    const profile =
      user.role === Role.STUDENT
        ? user.studentProfile
        : user.role === Role.SUPERVISOR
        ? user.supervisorProfile
        : user.adminProfile;

    if (profile) {
      const { id: _profileId, userId: _userId, ...rest } = profile as any;
      Object.assign(base, rest);
    }

    if (user.role === Role.SUPERVISOR && profile) {
      base.courses = this.stringifyList((profile as any).courses);
      base.researchAreas = this.stringifyList((profile as any).researchAreas);
    }
    if (user.role === Role.STUDENT && base.credits === undefined) {
      base.credits = user.studentProfile?.credits ?? 0;
    }

    return base;
  }

  async upsert(id: string, body: any) {
    const user = await this.prisma.user.findUnique({
      where: { email: id },
      include: {
        studentProfile: true,
        supervisorProfile: true,
        adminProfile: true,
      },
    });
    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    await this.prisma.user.update({
      where: { email: id },
      data: {
        name: body.name ?? user.name,
      },
    });

    if (user.role === Role.STUDENT) {
      const creditsValue = Number(body.credits);
      const credits = Number.isFinite(creditsValue)
        ? creditsValue
        : user.studentProfile?.credits ?? 0;
      await this.prisma.studentProfile.upsert({
        where: { userId: user.id },
        update: {
          major: body.major ?? user.studentProfile?.major ?? 'CS',
          credits,
          photoUrl: body.photoUrl ?? user.studentProfile?.photoUrl ?? null,
        },
        create: {
          userId: user.id,
          major: body.major ?? user.studentProfile?.major ?? 'CS',
          credits,
          photoUrl: body.photoUrl ?? null,
        },
      });
    }

    if (user.role === Role.SUPERVISOR) {
      const courses = this.parseList(body.courses);
      const researchAreas = this.parseList(body.researchAreas);
      await this.prisma.supervisorProfile.upsert({
        where: { userId: user.id },
        update: {
          courses: courses.length ? courses : user.supervisorProfile?.courses ?? [],
          researchAreas:
            researchAreas.length ? researchAreas : user.supervisorProfile?.researchAreas ?? [],
          photoUrl: body.photoUrl ?? user.supervisorProfile?.photoUrl ?? null,
        },
        create: {
          userId: user.id,
          courses: courses.length ? courses : user.supervisorProfile?.courses ?? [],
          researchAreas:
            researchAreas.length ? researchAreas : user.supervisorProfile?.researchAreas ?? [],
          photoUrl: body.photoUrl ?? null,
        },
      });
    }

    if (user.role === Role.ADMIN) {
      await this.prisma.adminProfile.upsert({
        where: { userId: user.id },
        update: {
          department: body.department ?? user.adminProfile?.department ?? 'Administración',
          photoUrl: body.photoUrl ?? user.adminProfile?.photoUrl ?? null,
        },
        create: {
          userId: user.id,
          department: body.department ?? user.adminProfile?.department ?? 'Administración',
          photoUrl: body.photoUrl ?? null,
        },
      });
    }

    return this.get(id);
  }

  private async ensureBucket() {
    if (!this.bucketReady) {
      this.bucketReady = (async () => {
        const exists = await this.minio.bucketExists(this.bucket).catch(() => false);
        if (!exists) {
          await this.minio.makeBucket(this.bucket, '');
        }
      })();
    }
    return this.bucketReady;
  }
  async getAvatarUploadUrl(userId: string) {
    await this.ensureBucket();
    const key = `avatars/${encodeURIComponent(userId)}`; // fixed key per user
    const url = await this.minio.presignedPutObject(this.bucket, key, 24 * 60 * 60);
    return {
      url: this.rewriteToPublic(url),
      key,
      view: `/api/profiles/${encodeURIComponent(userId)}/avatar/view`,
    };
  }
  async getAvatarReadStream(userId: string) {
    await this.ensureBucket();
    const key = `avatars/${encodeURIComponent(userId)}`;
    try {
      const stat = await this.minio.statObject(this.bucket, key);
      const stream = await this.minio.getObject(this.bucket, key);
      const contentType = (stat.metaData?.['content-type'] as string) || 'application/octet-stream';
      return { stream, contentType };
    } catch {
      return null;
    }
  }
  async uploadAvatarBuffer(userId: string, file: Express.Multer.File) {
    if (!file) {
      throw new Error('Archivo no recibido');
    }
    await this.ensureBucket();
    const key = `avatars/${encodeURIComponent(userId)}`;
    await this.minio.putObject(this.bucket, key, file.buffer, file.size, {
      'Content-Type': file.mimetype || 'application/octet-stream',
    });
    const user = await this.prisma.user.findUnique({
      where: { email: userId },
      include: {
        studentProfile: true,
        supervisorProfile: true,
        adminProfile: true,
      },
    });
    const view = `/api/profiles/${encodeURIComponent(userId)}/avatar/view`;
    if (user) {
      if (user.role === Role.STUDENT) {
        await this.prisma.studentProfile.upsert({
          where: { userId: user.id },
          update: { photoUrl: view },
          create: { userId: user.id, major: user.studentProfile?.major ?? 'CS', credits: user.studentProfile?.credits ?? 0, photoUrl: view },
        });
      } else if (user.role === Role.SUPERVISOR) {
        await this.prisma.supervisorProfile.upsert({
          where: { userId: user.id },
          update: { photoUrl: view },
          create: { userId: user.id, courses: user.supervisorProfile?.courses ?? [], researchAreas: user.supervisorProfile?.researchAreas ?? [], photoUrl: view },
        });
      } else if (user.role === Role.ADMIN) {
        await this.prisma.adminProfile.upsert({
          where: { userId: user.id },
          update: { photoUrl: view },
          create: { userId: user.id, department: user.adminProfile?.department ?? 'Administración', photoUrl: view },
        });
      }
    }
    return { key, view };
  }
  async listByArea(area?: string) {
    const supervisors = await this.prisma.supervisorProfile.findMany({
      where: area ? { researchAreas: { has: area } } : {},
      include: { user: true },
      orderBy: { user: { name: 'asc' } },
    });
    return {
      items: supervisors.map((sp) => ({
        id: sp.user.email,
        name: sp.user.name,
        researchAreas: sp.researchAreas,
        courses: sp.courses,
        photoUrl: sp.photoUrl ?? undefined,
      })),
    };
  }
  async listAreas() {
    const supervisors = await this.prisma.supervisorProfile.findMany({
      select: { researchAreas: true },
    });
    const areas = new Set<string>();
    supervisors.forEach((sp) => {
      sp.researchAreas.forEach((a) => areas.add(a));
    });
    return { items: Array.from(areas.values()).sort() };
  }
}
