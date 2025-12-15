import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import { ApplicationStatus } from '@prisma/client';

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  private serializeThread(thread: any) {
    return {
      id: thread.id,
      studentId: thread.student.email,
      studentName: thread.student.name,
      studentPhotoUrl: thread.student.studentProfile?.photoUrl || null,
      supervisorId: thread.supervisor.email,
      supervisorName: thread.supervisor.name,
      supervisorPhotoUrl: thread.supervisor.supervisorProfile?.photoUrl || null,
      updatedAt: thread.updatedAt,
    };
  }

  private serializeMessage(message: any) {
    return {
      id: message.id,
      threadId: message.threadId,
      senderId: message.sender.email,
      senderName: message.sender.name,
      text: message.text,
      createdAt: message.createdAt,
    };
  }

  private async findUserByEmail(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  async ensureThreadByInternalIds(studentId: string, supervisorId: string) {
    const existing = await this.prisma.chatThread.findFirst({ where: { studentId, supervisorId } });
    if (existing) return existing;
    return this.prisma.chatThread.create({ data: { studentId, supervisorId } });
  }

  async getThreadForStudent(email: string) {
    const student = await this.findUserByEmail(email);
    const approved = await this.prisma.application.findFirst({
      where: { studentId: student.id, status: ApplicationStatus.APPROVED },
      orderBy: { approvedAt: 'desc' },
    });
    if (!approved) return null;
    const thread = await this.ensureThreadByInternalIds(student.id, approved.supervisorId);
    const hydrated = await this.prisma.chatThread.findUnique({
      where: { id: thread.id },
      include: {
        student: { include: { studentProfile: true } },
        supervisor: { include: { supervisorProfile: true } },
      },
    });
    return hydrated ? this.serializeThread(hydrated) : null;
  }

  async listThreadsForSupervisor(email: string, query?: string) {
    const supervisor = await this.findUserByEmail(email);
    const acceptedStudents = await this.prisma.application.findMany({
      where: { supervisorId: supervisor.id, status: ApplicationStatus.APPROVED },
      select: { studentId: true },
    });
    const allowed = acceptedStudents.map((a) => a.studentId);
    if (allowed.length === 0) return [];
    const threads = await this.prisma.chatThread.findMany({
      where: {
        supervisorId: supervisor.id,
        studentId: { in: allowed },
        student: query
          ? {
              OR: [
                { name: { contains: query, mode: 'insensitive' } },
                { email: { contains: query, mode: 'insensitive' } },
              ],
            }
          : undefined,
      },
      include: {
        student: { include: { studentProfile: true } },
        supervisor: { include: { supervisorProfile: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
    return threads.map((t) => this.serializeThread(t));
  }

  async getMessages(threadId: string) {
    const messages = await this.prisma.chatMessage.findMany({
      where: { threadId },
      orderBy: { createdAt: 'asc' },
      include: { sender: true },
    });
    return messages.map((m) => this.serializeMessage(m));
  }

  async appendMessageFromEmail(threadId: string, senderEmail: string, text: string) {
    if (!text?.trim()) throw new BadRequestException('Mensaje vac铆o');
    const sender = await this.findUserByEmail(senderEmail);
    const thread = await this.prisma.chatThread.findUnique({ where: { id: threadId } });
    if (!thread) throw new NotFoundException('Conversaci贸n no encontrada');
    if (sender.id !== thread.studentId && sender.id !== thread.supervisorId) {
      throw new ForbiddenException('No autorizado a participar en esta conversaci贸n');
    }
    const saved = await this.prisma.chatMessage.create({
      data: {
        threadId,
        senderId: sender.id,
        text: text.trim(),
      },
      include: { sender: true },
    });
    await this.prisma.chatThread.update({ where: { id: threadId }, data: { updatedAt: new Date() } });
    return this.serializeMessage(saved);
  }

  async isParticipant(threadId: string, userEmail: string) {
    const user = await this.findUserByEmail(userEmail);
    const thread = await this.prisma.chatThread.findUnique({ where: { id: threadId } });
    if (!thread) return false;
    return thread.studentId === user.id || thread.supervisorId === user.id;
  }
}


