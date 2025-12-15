import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PrismaService } from '../../prisma.service';
import { ThesisStage, ApplicationStatus } from '@prisma/client';

@Injectable()
export class ThesesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: PaginationDto) {
    const page = q.page || 1;
    const pageSize = q.pageSize || 10;
    const items = await this.prisma.thesis.findMany({
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    const total = await this.prisma.thesis.count();
    return { items, page, pageSize, total };
  }

  async createFor(studentEmail: string, supervisorEmail: string, researchArea?: string) {
    const student = await this.prisma.user.findUnique({ where: { email: studentEmail } });
    const supervisor = await this.prisma.user.findUnique({ where: { email: supervisorEmail } });
    if (!student || !supervisor) throw new BadRequestException('Usuario no encontrado');
    const existing = await this.prisma.thesis.findFirst({ where: { studentId: student.id, supervisorId: supervisor.id } });
    if (existing) return existing;
    return this.prisma.thesis.create({
      data: {
        studentId: student.id,
        supervisorId: supervisor.id,
        ...(await this.pickTopic(student.id) ? { topicId: await this.pickTopic(student.id) } : {}),
        stage: ThesisStage.PROPOSAL,
        progress: 0,
      } as any,
    });
  }

  private async pickTopic(studentId: string): Promise<string | null> {
    const app = await this.prisma.application.findFirst({
      where: { studentId, status: ApplicationStatus.APPROVED },
      orderBy: { approvedAt: 'desc' },
      select: { topicId: true },
    });
    return app?.topicId ?? null;
  }

  async statusByStudent(studentEmail: string) {
    const student = await this.prisma.user.findUnique({ where: { email: studentEmail } });
    if (!student) throw new NotFoundException('Estudiante no encontrado');
    const thesis = await this.prisma.thesis.findFirst({
      where: { studentId: student.id },
    });
    if (!thesis) {
      return { stage: 'NOT_STARTED' };
    }
    return {
      stage: thesis.stage,
      score: thesis.score,
      lastSubmissionKey: thesis.lastSubmissionKey,
    };
  }

  async markUploaded(studentEmail: string, fileKey: string) {
    const student = await this.prisma.user.findUnique({ where: { email: studentEmail } });
    if (!student) throw new NotFoundException('Estudiante no encontrado');
    let thesis = await this.prisma.thesis.findFirst({ where: { studentId: student.id } });
    if (!thesis) {
      throw new BadRequestException('Aun no tienes director asignado');
    }
    thesis = await this.prisma.thesis.update({
      where: { id: thesis.id },
      data: {
        stage: ThesisStage.MIDTERM,
        lastSubmissionKey: fileKey,
        lastSubmissionAt: new Date(),
      },
    });
    return thesis;
  }

  async markDownloaded(supervisorEmail: string, studentEmail: string) {
    const supervisor = await this.prisma.user.findUnique({ where: { email: supervisorEmail } });
    const student = await this.prisma.user.findUnique({ where: { email: studentEmail } });
    if (!supervisor || !student) throw new NotFoundException('Usuario no encontrado');
    const thesis = await this.prisma.thesis.findFirst({ where: { studentId: student.id, supervisorId: supervisor.id } });
    if (!thesis) throw new NotFoundException('Tesis no encontrada');
    return this.prisma.thesis.update({
      where: { id: thesis.id },
      data: { stage: ThesisStage.REVIEW, lastDownloadedAt: new Date() },
    });
  }

  async pass(supervisorEmail: string, studentEmail: string) {
    const supervisor = await this.prisma.user.findUnique({ where: { email: supervisorEmail } });
    const student = await this.prisma.user.findUnique({ where: { email: studentEmail } });
    if (!supervisor || !student) throw new NotFoundException('Usuario no encontrado');
    const thesis = await this.prisma.thesis.findFirst({ where: { studentId: student.id, supervisorId: supervisor.id } });
    if (!thesis) throw new NotFoundException('Tesis no encontrada');
    return this.prisma.thesis.update({
      where: { id: thesis.id },
      data: { stage: ThesisStage.DEFENSE, passedAt: new Date() },
    });
  }

  async grade(supervisorEmail: string, studentEmail: string, score: number) {
    if (score < 0 || score > 10) throw new BadRequestException('Calificacion entre 0 y 10');
    const supervisor = await this.prisma.user.findUnique({ where: { email: supervisorEmail } });
    const student = await this.prisma.user.findUnique({ where: { email: studentEmail } });
    if (!supervisor || !student) throw new NotFoundException('Usuario no encontrado');
    const thesis = await this.prisma.thesis.findFirst({ where: { studentId: student.id, supervisorId: supervisor.id } });
    if (!thesis) throw new NotFoundException('Tesis no encontrada');
    return this.prisma.thesis.update({
      where: { id: thesis.id },
      data: { stage: ThesisStage.ARCHIVED, score },
    });
  }

  async listForSupervisor(supervisorEmail: string, query?: string) {
    const supervisor = await this.prisma.user.findUnique({ where: { email: supervisorEmail } });
    if (!supervisor) throw new NotFoundException('Supervisor no encontrado');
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
      include: { student: { include: { studentProfile: true } } },
    });
    const results = [];
    for (const app of apps) {
      let thesis = await this.prisma.thesis.findFirst({ where: { studentId: app.studentId, supervisorId: supervisor.id } });
      if (!thesis) {
        const topic = app.topicId ?? (await this.pickTopic(app.studentId)) ?? undefined;
        thesis = await this.prisma.thesis.create({
          data: {
            studentId: app.studentId,
            supervisorId: supervisor.id,
            ...(topic ? { topicId: topic } : {}),
            stage: ThesisStage.PROPOSAL,
          } as any,
        });
      }
      results.push({
        applicationId: app.id,
        thesisId: thesis.id,
        studentId: app.student.email,
        studentName: app.student.name,
        studentPhotoUrl: app.student.studentProfile?.photoUrl || null,
        stage: thesis.stage,
        lastSubmissionKey: thesis.lastSubmissionKey,
        approvedAt: app.approvedAt,
        researchArea: app.researchArea,
        score: thesis.score,
      });
    }
    return { items: results };
  }
}
