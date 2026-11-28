import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;

  constructor(private readonly config: ConfigService) {
    if (this.config.get<string>('mail.driver') === 'smtp') {
      const host = this.config.get<string>('mail.host');
      if (host) {
        this.transporter = createTransport({
          host,
          port: this.config.get<number>('mail.port') ?? 587,
          secure: (this.config.get<number>('mail.port') ?? 587) === 465,
          auth: {
            user: this.config.get<string>('mail.user') ?? '',
            pass: this.config.get<string>('mail.pass') ?? '',
          },
        });
      } else {
        this.transporter = null;
      }
    } else {
      this.transporter = null;
    }
  }

  async sendVerification(to: string, name: string, token: string): Promise<void> {
    const url = `${this.config.get<string>('storage.publicAppUrl') ?? 'http://localhost:3000'}/verificar-correo?token=${encodeURIComponent(token)}`;
    await this.send(
      to,
      'Verifica tu correo en PetFinder',
      `<h1>Hola, ${this.escapeHtml(name)}</h1>
       <p>Gracias por registrarte en PetFinder. Confirma tu correo para activar tu cuenta.</p>
       <p><a href="${url}">Verificar mi correo</a></p>
       <p>Si no fuiste tú, ignora este mensaje.</p>`,
      `Verifica tu correo en PetFinder: ${url}`,
    );
  }

  async sendPasswordReset(to: string, name: string, token: string): Promise<void> {
    const url = `${this.config.get<string>('storage.publicAppUrl') ?? 'http://localhost:3000'}/restablecer-contrasena?token=${encodeURIComponent(token)}`;
    await this.send(
      to,
      'Restablece tu contraseña de PetFinder',
      `<h1>Hola, ${this.escapeHtml(name)}</h1>
       <p>Recibimos una solicitud para restablecer tu contraseña.</p>
       <p><a href="${url}">Restablecer contraseña</a></p>
       <p>Este enlace vence en 1 hora. Si no fuiste tú, ignora este mensaje.</p>`,
      `Restablece tu contraseña en PetFinder: ${url}`,
    );
  }

  /** Nunca lanza: un fallo de correo no debe bloquear registro ni recuperación. */
  private async send(to: string, subject: string, html: string, text: string): Promise<void> {
    const from = this.config.get<string>('mail.from') ?? 'PetFinder <no-reply@petfinder.local>';

    if (!this.transporter) {
      this.logger.log(`[MAIL console] Para: ${to} | Asunto: ${subject} | ${text}`);
      return;
    }

    try {
      await this.transporter.sendMail({ from, to, subject, html, text });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`No se pudo enviar correo a ${to}: ${message}`);
    }
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
