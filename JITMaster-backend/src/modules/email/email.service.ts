import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter;
  private readonly logger = new Logger(EmailService.name);
  private readonly fromEmail: string;
  private readonly isConfigured: boolean;

  constructor(private configService: ConfigService) {
    const user = this.configService.get<string>('SMTP_USER');
    const pass = this.configService.get<string>('SMTP_PASS')?.replace(/\s/g, '');

    this.fromEmail = user || 'noreply@jitmaster.com';
    this.isConfigured = !!(user && pass);

    this.logger.log(`SMTP_USER: ${user ? user : '(not set)'}`);
    this.logger.log(`SMTP_PASS: ${pass ? '****' + pass.slice(-4) : '(not set)'}`);
    this.logger.log(`Email configured: ${this.isConfigured}`);

    if (this.isConfigured) {
      this.transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        auth: { user, pass },
      });

      this.transporter.verify().then(() => {
        this.logger.log('SMTP connection verified - ready to send emails');
      }).catch((err) => {
        this.logger.error(`SMTP connection FAILED: ${err.message}`);
      });
    }
  }

  async sendEmail(to: string, subject: string, html: string): Promise<boolean> {
    this.logger.log(`>>> sendEmail called: "${subject}" → ${to}`);

    if (!this.isConfigured) {
      this.logger.warn(`Email SKIPPED (not configured): "${subject}" → ${to}`);
      return false;
    }

    try {
      const info = await this.transporter.sendMail({
        from: `"JITMaster Inventory" <${this.fromEmail}>`,
        to,
        subject,
        html,
      });
      this.logger.log(`Email SENT: "${subject}" → ${to} | MessageId: ${info.messageId}`);
      return true;
    } catch (error) {
      this.logger.error(`Email FAILED: "${subject}" → ${to} | Error: ${error.message}`);
      return false;
    }
  }

  async sendTestEmail(to: string): Promise<{ success: boolean; message: string }> {
    this.logger.log(`Test email requested → ${to}`);
    const success = await this.sendEmail(
      to,
      'JITMaster - Test Email',
      `<div style="font-family:sans-serif;padding:20px;">
        <h2 style="color:#2563eb;">JITMaster Email Test</h2>
        <p>If you're reading this, email sending is working correctly.</p>
        <p style="color:#64748b;font-size:12px;">Sent at: ${new Date().toISOString()}</p>
      </div>`,
    );
    return {
      success,
      message: success ? `Test email sent to ${to}` : 'Failed to send test email - check terminal logs',
    };
  }
}
