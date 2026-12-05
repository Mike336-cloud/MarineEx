import { Injectable, Logger } from '@nestjs/common';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly sentMessages: EmailMessage[] = [];

  async sendMail(msg: EmailMessage): Promise<void> {
    const provider = process.env.EMAIL_PROVIDER ?? 'console';
    this.sentMessages.push(msg);

    if (provider === 'console' || !process.env.SMTP_HOST) {
      this.logger.log(
        `[DEV EMAIL] To=${msg.to} | Subject="${msg.subject}" | Body="${msg.text}"`,
      );
      return;
    }

    // Production SMTP integration hook would dispatch here when configured
    this.logger.log(`[SMTP DISPATCH] To=${msg.to} | Subject="${msg.subject}"`);
  }

  getDevOutbox(): readonly EmailMessage[] {
    return this.sentMessages;
  }
}

