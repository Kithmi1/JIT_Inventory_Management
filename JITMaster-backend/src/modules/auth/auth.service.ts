import { Injectable, UnauthorizedException, BadRequestException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { EmailService } from '../email/email.service';
import { RegisterDto } from './dto/register.dto';
import { Role } from '../../common/enums';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private otpStore = new Map<string, { otp: string; expiresAt: number }>();

  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private emailService: EmailService,
  ) {}

  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.usersService.findByEmail(email);
    if (!user || !user.isActive) return null;

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return null;

    const { password: _, ...result } = user.toObject();
    return result;
  }

  async login(user: any) {
    const payload = {
      email: user.email,
      sub: user._id,
      role: user.role,
    };

    await this.usersService.updateLastLogin(user._id.toString());

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        department: user.department,
        phone: user.phone,
        profileImage: user.profileImage,
      },
    };
  }

  async register(registerDto: RegisterDto) {
    const user = await this.usersService.create({
      ...registerDto,
      role: registerDto.role || Role.STOCK_MAINTAINER,
    });

    const payload = {
      email: user.email,
      sub: user._id,
      role: user.role,
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        department: user.department,
      },
    };
  }

  async getProfile(userId: string) {
    return this.usersService.findById(userId);
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    await this.usersService.changePassword(userId, currentPassword, newPassword);
    return { message: 'Password changed successfully' };
  }

  async forgotPassword(email: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      return { message: 'If an account exists, an OTP has been sent.' };
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    this.otpStore.set(email.toLowerCase(), { otp, expiresAt: Date.now() + 10 * 60 * 1000 });

    await this.emailService.sendEmail(
      user.email,
      'JITMaster - Password Reset OTP',
      `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Roboto,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:40px 20px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 6px rgba(0,0,0,0.05);">
<tr><td style="background:linear-gradient(135deg,#2563eb,#4f46e5);padding:32px 40px;text-align:center;">
<span style="color:#fff;font-size:24px;font-weight:700;">JITMaster</span>
<p style="color:rgba(255,255,255,0.8);font-size:13px;margin:8px 0 0 0;">Password Reset</p>
</td></tr>
<tr><td style="padding:32px 40px;">
<p style="color:#1e293b;font-size:16px;margin:0 0 8px 0;">Hello <strong>${user.firstName} ${user.lastName}</strong>,</p>
<p style="color:#64748b;font-size:14px;margin:0 0 24px 0;line-height:1.6;">
Use the following OTP to reset your password. This code expires in <strong>10 minutes</strong>.
</p>
<table cellpadding="0" cellspacing="0" style="margin:0 auto 24px auto;">
<tr><td style="background:#f1f5f9;border:2px dashed #2563eb;border-radius:12px;padding:20px 40px;text-align:center;">
<span style="font-size:36px;font-weight:700;letter-spacing:8px;color:#2563eb;">${otp}</span>
</td></tr>
</table>
<p style="color:#94a3b8;font-size:13px;margin:0;">If you didn't request this, you can safely ignore this email. Do not share this code with anyone.</p>
</td></tr>
<tr><td style="background:#f8fafc;padding:24px 40px;border-top:1px solid #e2e8f0;">
<p style="color:#94a3b8;font-size:12px;margin:0;text-align:center;">
This is an automated message from JITMaster Inventory System.
</p></td></tr>
</table>
</td></tr></table>
</body></html>`,
    );

    this.logger.log(`Password reset OTP sent to ${email}`);
    return { message: 'If an account exists, an OTP has been sent.' };
  }

  async verifyOtp(email: string, otp: string) {
    const stored = this.otpStore.get(email.toLowerCase());
    if (!stored) {
      throw new BadRequestException('No OTP found. Please request a new one.');
    }
    if (Date.now() > stored.expiresAt) {
      this.otpStore.delete(email.toLowerCase());
      throw new BadRequestException('OTP has expired. Please request a new one.');
    }
    if (stored.otp !== otp) {
      throw new BadRequestException('Invalid OTP. Please try again.');
    }

    const resetToken = this.jwtService.sign(
      { email, purpose: 'reset' },
      { expiresIn: '15m' },
    );

    this.otpStore.delete(email.toLowerCase());
    return { message: 'OTP verified', resetToken };
  }

  async resetPassword(resetToken: string, newPassword: string) {
    try {
      const payload = this.jwtService.verify(resetToken);
      if (payload.purpose !== 'reset') {
        throw new UnauthorizedException('Invalid reset token');
      }
      await this.usersService.resetPasswordByEmail(payload.email, newPassword);
      return { message: 'Password reset successfully. You can now sign in.' };
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        throw new UnauthorizedException('Session expired. Please start over.');
      }
      throw new UnauthorizedException('Invalid or expired reset token.');
    }
  }
}
