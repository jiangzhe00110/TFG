import { BadRequestException, Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import { ApplicationStatus } from '@prisma/client';
import { ChatService } from '../chat/chat.service';

@Injectable()
export class ApplicationsService {
  constructor(private readonly prisma: PrismaService, private readonly chat: ChatService) {}

  private async findUserByEmail(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new NotFoundException(`Usuario ${email} no encontrado`);
    return user;
  }

  private serialize(application: any) {
    return {
      id: application.id,
      status: application.status,
      reason: application.reason,
      intro: application.intro,
      researchArea: application.researchArea,
      createdAt: application.createdAt,
      decidedAt: application.decidedAt,
      approvedAt: application.approvedAt,
      studentId: application.student.email,
      studentName: application.student.name,
      studentPhotoUrl: application.student.studentProfile?.photoUrl || null,
      supervisorId: application.supervisor.email,
      supervisorName: application.supervisor.name,
      supervisorPhotoUrl: application.supervisor.supervisorProfile?.photoUrl || null,
    };
  }

  async create(body: any) {
    const student = await this.findUserByEmail(body.studentId);
    const supervisor = await this.findUserByEmail(body.supervisorId);

    const latest = await this.prisma.application.findFirst({
      where: { studentId: student.id },
      orderBy: { createdAt: 'desc' },
    });
    if (latest && latest.status !== ApplicationStatus.REJECTED) {
      throw new BadRequestException('Ya existe una solicitud en curso.');
    }

    const data: any = {
      studentId: student.id,
      supervisorId: supervisor.id,
      researchArea: body.researchArea,
      intro: body.intro,
    };
    if (body.topicId) data.topic = { connect: { id: body.topicId } };

    const created = await this.prisma.application.create({
      data,
      include: {
        student: { include: { studentProfile: true } },
        supervisor: { include: { supervisorProfile: true } },
      },
    });
    return this.serialize(created);
  }

  async latestByStudent(studentEmail: string) {
    const student = await this.findUserByEmail(studentEmail);
    const app = await this.prisma.application.findFirst({
      where: { studentId: student.id },
      orderBy: { createdAt: 'desc' },
      include: {
        student: { include: { studentProfile: true } },
        supervisor: { include: { supervisorProfile: true } },
      },
    });
    return app ? this.serialize(app) : null;
  }

  async listPendingForSupervisor(supervisorEmail: string) {
    const supervisor = await this.findUserByEmail(supervisorEmail);
    const apps = await this.prisma.application.findMany({
      where: { supervisorId: supervisor.id, status: ApplicationStatus.PENDING },
      orderBy: { createdAt: 'asc' },
      include: {
        student: { include: { studentProfile: true } },
        supervisor: { include: { supervisorProfile: true } },
      },
    });
    return { items: apps.map((a) => this.serialize(a)) };
  }

  async decide(id: string, approve: boolean, reason?: string) {
    const application = await this.prisma.application.findUnique({
      where: { id },
      include: {
        student: { include: { studentProfile: true } },
        supervisor: { include: { supervisorProfile: true } },
      },
    });
    if (!application) throw new NotFoundException('Solicitud no encontrada');

    const status = approve ? ApplicationStatus.APPROVED : ApplicationStatus.REJECTED;
    const updated = await this.prisma.application.update({
      where: { id },
      data: {
        status,
        reason: approve ? null : reason || 'Rechazado',
        decidedAt: new Date(),
        approvedAt: approve ? new Date() : null,
      },
      include: {
        student: { include: { studentProfile: true } },
        supervisor: { include: { supervisorProfile: true } },
      },
    });

    if (approve) {
      await this.chat.ensureThreadByInternalIds(updated.studentId, updated.supervisorId);
      const existingThesis = await this.prisma.thesis.findFirst({
        where: { studentId: updated.studentId, supervisorId: updated.supervisorId },
      });
      if (!existingThesis) {
        await this.prisma.thesis.create({
          data: {
            studentId: updated.studentId,
            supervisorId: updated.supervisorId,
            ...(updated.topicId ? { topicId: updated.topicId } : {}),
          } as any,
        });
      }
      await this.notify(updated.studentId, 'application', {
        title: 'Solicitud aceptada',
        message: `El director ${updated.supervisor.name} acepto tu solicitud`,
      });
    } else {
      await this.notify(updated.studentId, 'application', {
        title: 'Solicitud rechazada',
        message: reason || 'Tu solicitud fue rechazada',
      });
    }

    return this.serialize(updated);
  }

  async resetByStudent(studentEmail: string) {
    const student = await this.findUserByEmail(studentEmail);
    const latest = await this.prisma.application.findFirst({
      where: { studentId: student.id },
      orderBy: { createdAt: 'desc' },
    });
    if (!latest || latest.status !== ApplicationStatus.REJECTED) {
      throw new BadRequestException('No hay solicitud rechazada para reiniciar');
    }
    await this.prisma.application.delete({ where: { id: latest.id } });
    return { ok: true };
  }

  async listAccepted(supervisorEmail: string, query?: string) {
    const supervisor = await this.findUserByEmail(supervisorEmail);
    const apps = await this.prisma.application.findMany({
      where: {
        supervisorId: supervisor.id,
        status: ApplicationStatus.APPROVED,
        student: query
          ? {
              OR: [
                { name: { contains: query, mode: 'insensitive' } },
                { email: { contains: query, mode: 'insensitive' } },
              ],
            }
          : undefined,
      },
      orderBy: { approvedAt: 'desc' },
      include: {
        student: { include: { studentProfile: true } },
        supervisor: { include: { supervisorProfile: true } },
      },
    });
    return {
      items: apps.map((a) => ({
        applicationId: a.id,
        studentId: a.student.email,
        studentName: a.student.name,
        studentPhotoUrl: a.student.studentProfile?.photoUrl || null,
        approvedAt: a.approvedAt,
        researchArea: a.researchArea,
      })),
    };
  }

  async removeStudent(applicationId: string, supervisorEmail: string, reason: string) {
    const supervisor = await this.findUserByEmail(supervisorEmail);
    const application = await this.prisma.application.findUnique({
      where: { id: applicationId },
      include: { student: true },
    });
    if (!application || application.supervisorId !== supervisor.id) {
      throw new ForbiddenException('No puede modificar esta solicitud');
    }
    if (application.status !== ApplicationStatus.APPROVED) {
      throw new BadRequestException('Solo puedes eliminar estudiantes aceptados');
    }
    const updated = await this.prisma.application.update({
      where: { id: applicationId },
      data: {
        status: ApplicationStatus.REJECTED,
        reason: reason || 'Removido por el director',
        decidedAt: new Date(),
        approvedAt: null,
      },
    });
    await this.notify(updated.studentId, 'application', {
      title: 'El director te ha removido',
      message: reason || 'Tu director te removio de su lista',
    });
    return { ok: true };
  }

  private async notify(userId: string, type: string, payload: any) {
    await this.prisma.notification.create({
      data: {
        userId,
        type,
        payload,
      },
    });
  }
}
