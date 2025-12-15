import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import { ApplicationStatus, Role, Prisma } from '@prisma/client';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  private normalizeQuery(q?: string) {
    const value = q?.trim();
    return value && value.length > 0 ? value : undefined;
  }

  async listSupervisors(q?: string) {
    const query = this.normalizeQuery(q);
    const supervisors = await this.prisma.user.findMany({
      where: {
        role: Role.SUPERVISOR,
        ...(query
          ? {
              OR: [
                { name: { contains: query, mode: 'insensitive' } },
                { email: { contains: query, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: { supervisorProfile: true },
    });
    return supervisors.map((s) => ({
      id: s.id,
      email: s.email,
      name: s.name,
      createdAt: s.createdAt,
      courses: s.supervisorProfile?.courses ?? [],
      researchAreas: s.supervisorProfile?.researchAreas ?? [],
    }));
  }

  async listStudents(q?: string) {
    const query = this.normalizeQuery(q);
    const students = await this.prisma.user.findMany({
      where: {
        role: Role.STUDENT,
        ...(query
          ? {
              OR: [
                { name: { contains: query, mode: 'insensitive' } },
                { email: { contains: query, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: { studentProfile: true },
    });
    return students.map((s) => ({
      id: s.id,
      email: s.email,
      name: s.name,
      createdAt: s.createdAt,
      major: s.studentProfile?.major ?? '',
      credits: s.studentProfile?.credits ?? 0,
    }));
  }

  async listAssignments(q?: string) {
    const query = this.normalizeQuery(q);
    const assignments = await this.prisma.application.findMany({
      where: {
        status: ApplicationStatus.APPROVED,
        ...(query
          ? {
              OR: [
                { student: { OR: [{ name: { contains: query, mode: 'insensitive' } }, { email: { contains: query, mode: 'insensitive' } }] } },
                { supervisor: { OR: [{ name: { contains: query, mode: 'insensitive' } }, { email: { contains: query, mode: 'insensitive' } }] } },
              ],
            }
          : {}),
      },
      orderBy: { approvedAt: 'desc' },
      include: { student: true, supervisor: true },
    });
    return assignments.map((a) => ({
      id: a.id,
      approvedAt: a.approvedAt,
      student: { id: a.student.id, name: a.student.name, email: a.student.email },
      supervisor: { id: a.supervisor.id, name: a.supervisor.name, email: a.supervisor.email },
    }));
  }

  async listResearchAreas(q?: string) {
    const query = this.normalizeQuery(q);
    const supervisors = await this.prisma.user.findMany({
      where: { role: Role.SUPERVISOR },
      include: { supervisorProfile: true },
    });
    const items: { supervisorId: string; supervisorName?: string; supervisorEmail: string; area: string }[] = [];
    supervisors.forEach((s) => {
      (s.supervisorProfile?.researchAreas || []).forEach((area) => {
        items.push({ supervisorId: s.id, supervisorName: s.name, supervisorEmail: s.email, area });
      });
    });
    if (!query) return items;
    const qLower = query.toLowerCase();
    return items.filter(
      (i) =>
        i.area.toLowerCase().includes(qLower) ||
        (i.supervisorName && i.supervisorName.toLowerCase().includes(qLower)) ||
        i.supervisorEmail.toLowerCase().includes(qLower),
    );
  }

  async deleteResearchArea(supervisorId: string, area: string) {
    const sup = await this.prisma.supervisorProfile.findUnique({ where: { userId: supervisorId } });
    if (!sup || !sup.researchAreas.includes(area)) throw new BadRequestException('Área no encontrada');
    const next = sup.researchAreas.filter((a) => a !== area);
    await this.prisma.supervisorProfile.update({ where: { userId: supervisorId }, data: { researchAreas: next } });
    return { removed: true, supervisorId, area };
  }

  private async cleanupThreads(prisma: PrismaService | Prisma.TransactionClient, userId: string) {
    const threads = await prisma.chatThread.findMany({
      where: { OR: [{ studentId: userId }, { supervisorId: userId }] },
      select: { id: true },
    });
    const ids = threads.map((t) => t.id);
    if (ids.length > 0) {
      await prisma.chatMessage.deleteMany({ where: { threadId: { in: ids } } });
      await prisma.chatThread.deleteMany({ where: { id: { in: ids } } });
    }
    await prisma.chatMessage.deleteMany({ where: { senderId: userId } });
  }

  private async cleanupTheses(prisma: PrismaService | Prisma.TransactionClient, where: { studentId?: string; supervisorId?: string }) {
    const theses = await prisma.thesis.findMany({ where, select: { id: true } });
    const thesisIds = theses.map((t) => t.id);
    if (thesisIds.length === 0) return;
    const submissions = await prisma.submission.findMany({ where: { thesisId: { in: thesisIds } }, select: { id: true } });
    const submissionIds = submissions.map((s) => s.id);
    if (submissionIds.length > 0) {
      await prisma.annotation.deleteMany({ where: { submissionId: { in: submissionIds } } });
      await prisma.submission.deleteMany({ where: { id: { in: submissionIds } } });
    }
    await prisma.thesis.deleteMany({ where: { id: { in: thesisIds } } });
  }

  async deleteUser(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new BadRequestException('Usuario no encontrado');
    if (user.role === Role.ADMIN) throw new BadRequestException('No se puede eliminar a otro administrador');

    await this.prisma.$transaction(async (tx) => {
      await this.cleanupThreads(tx, user.id);
      await tx.notification.deleteMany({ where: { userId: user.id } });
      await tx.auditLog.deleteMany({ where: { actorId: user.id } });

      if (user.role === Role.STUDENT) {
        await tx.application.deleteMany({ where: { studentId: user.id } });
        await this.cleanupTheses(tx, { studentId: user.id });
        await tx.studentProfile.deleteMany({ where: { userId: user.id } });
      } else if (user.role === Role.SUPERVISOR) {
        await tx.application.deleteMany({ where: { supervisorId: user.id } });
        await this.cleanupTheses(tx, { supervisorId: user.id });
        await tx.supervisorProfile.deleteMany({ where: { userId: user.id } });
        await tx.topic.deleteMany({ where: { createdById: user.id } });
      }

      await tx.chatMessage.deleteMany({ where: { senderId: user.id } });
      await tx.user.delete({ where: { id: user.id } });
    });

    return { removed: true };
  }
}
