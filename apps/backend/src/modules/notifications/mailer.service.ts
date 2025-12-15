import { Injectable, Logger } from '@nestjs/common';
import nodemailer from 'nodemailer';

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);
  private readonly transporter: nodemailer.Transporter | null;
  private readonly from: string;

  constructor() {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 0);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const secure = String(process.env.SMTP_SECURE || 'false') === 'true';
    this.from = process.env.NOTIFY_FROM || 'no-reply@tesis.local';

    if (!host || !port) {
      this.logger.warn('SMTP no configurado. Envío de correo deshabilitado.');
      this.transporter = null;
    } else {
      this.transporter = nodemailer.createTransport({ host, port, secure, auth: user ? { user, pass } : undefined });
    }
  }

  async send(to: string, subject: string, text: string) {
    if (!this.transporter) {
      this.logger.warn(`Correo no enviado (SMTP deshabilitado) -> ${to} | ${subject}`);
      return { ok: false };
    }
    await this.transporter.sendMail({ from: this.from, to, subject, text });
    return { ok: true };
  }
}

