import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { User, UserDocument } from './schemas/user.schema';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { EmailService } from '../email/email.service';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private emailService: EmailService,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<UserDocument> {
    const existing = await this.userModel.findOne({ email: createUserDto.email });
    if (existing) {
      throw new ConflictException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);
    const user = new this.userModel({
      ...createUserDto,
      password: hashedPassword,
    });
    return user.save();
  }

  async findAll(paginationDto: PaginationDto) {
    const { page = 1, limit = 10, search } = paginationDto;
    const skip = (page - 1) * limit;

    const filter: any = {};
    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const [users, total] = await Promise.all([
      this.userModel.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
      this.userModel.countDocuments(filter),
    ]);

    return {
      users,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: string): Promise<UserDocument> {
    const user = await this.userModel.findById(id);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email }).select('+password');
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<UserDocument> {
    const user = await this.userModel.findByIdAndUpdate(id, updateUserDto, {
      returnDocument: 'after',
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async deactivate(id: string, reason: string): Promise<UserDocument> {
    const user = await this.userModel.findByIdAndUpdate(
      id,
      { isActive: false, deactivationReason: reason },
      { returnDocument: 'after' },
    );
    if (!user) throw new NotFoundException('User not found');

    await this.emailService.sendEmail(
      user.email,
      'JITMaster - Account Deactivated',
      `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Roboto,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:40px 20px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 6px rgba(0,0,0,0.05);">
<tr><td style="background:linear-gradient(135deg,#dc2626,#b91c1c);padding:32px 40px;text-align:center;">
<span style="color:#fff;font-size:24px;font-weight:700;">JITMaster</span>
<p style="color:rgba(255,255,255,0.85);font-size:13px;margin:8px 0 0 0;">Account Deactivated</p>
</td></tr>
<tr><td style="padding:32px 40px;">
<p style="color:#1e293b;font-size:16px;margin:0 0 8px 0;">Hello <strong>${user.firstName} ${user.lastName}</strong>,</p>
<p style="color:#64748b;font-size:14px;margin:0 0 24px 0;line-height:1.6;">
Your JITMaster account has been deactivated by an administrator. You will not be able to sign in until it is reactivated.
</p>
<table cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 24px 0;">
<tr><td style="background:#fef2f2;border:1px solid #fecaca;border-radius:12px;padding:16px 20px;">
<p style="color:#991b1b;font-size:12px;font-weight:600;margin:0 0 4px 0;text-transform:uppercase;">Reason</p>
<p style="color:#7f1d1d;font-size:14px;margin:0;line-height:1.5;">${reason}</p>
</td></tr>
</table>
<p style="color:#94a3b8;font-size:13px;margin:0;">If you believe this is a mistake, please contact your administrator.</p>
</td></tr>
<tr><td style="background:#f8fafc;padding:24px 40px;border-top:1px solid #e2e8f0;">
<p style="color:#94a3b8;font-size:12px;margin:0;text-align:center;">
This is an automated message from JITMaster Inventory System.
</p></td></tr>
</table>
</td></tr></table>
</body></html>`,
    );

    return user;
  }

  async activate(id: string): Promise<UserDocument> {
    const user = await this.userModel.findByIdAndUpdate(
      id,
      { isActive: true, deactivationReason: '' },
      { returnDocument: 'after' },
    );
    if (!user) throw new NotFoundException('User not found');

    await this.emailService.sendEmail(
      user.email,
      'JITMaster - Account Reactivated',
      `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Roboto,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:40px 20px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 6px rgba(0,0,0,0.05);">
<tr><td style="background:linear-gradient(135deg,#16a34a,#15803d);padding:32px 40px;text-align:center;">
<span style="color:#fff;font-size:24px;font-weight:700;">JITMaster</span>
<p style="color:rgba(255,255,255,0.85);font-size:13px;margin:8px 0 0 0;">Account Reactivated</p>
</td></tr>
<tr><td style="padding:32px 40px;">
<p style="color:#1e293b;font-size:16px;margin:0 0 8px 0;">Hello <strong>${user.firstName} ${user.lastName}</strong>,</p>
<p style="color:#64748b;font-size:14px;margin:0 0 24px 0;line-height:1.6;">
Good news — your JITMaster account has been reactivated by an administrator. You can sign in again using your existing credentials.
</p>
</td></tr>
<tr><td style="background:#f8fafc;padding:24px 40px;border-top:1px solid #e2e8f0;">
<p style="color:#94a3b8;font-size:12px;margin:0;text-align:center;">
This is an automated message from JITMaster Inventory System.
</p></td></tr>
</table>
</td></tr></table>
</body></html>`,
    );

    return user;
  }

  async updateLastLogin(id: string): Promise<void> {
    await this.userModel.findByIdAndUpdate(id, { lastLogin: new Date() });
  }

  async changePassword(
    id: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.userModel.findById(id).select('+password');
    if (!user) throw new NotFoundException('User not found');

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      throw new ConflictException('Current password is incorrect');
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
  }

  async resetPasswordByEmail(email: string, newPassword: string): Promise<void> {
    const user = await this.userModel.findOne({ email });
    if (!user) throw new NotFoundException('User not found');
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
  }
}
