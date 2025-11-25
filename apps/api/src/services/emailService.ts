import { resend } from '../config/clients';

export class EmailService {
  async sendTemplateEmail(to: string, subject: string, html: string) {
    await resend.emails.send({
      from: 'Lovebirds <noreply@lovebirds.app>',
      to,
      subject,
      html,
    });
  }
}
