import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Supplier, SupplierDocument } from './schemas/supplier.schema';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { EmailService } from '../email/email.service';

@Injectable()
export class SuppliersService {
  constructor(
    @InjectModel(Supplier.name) private supplierModel: Model<SupplierDocument>,
    private emailService: EmailService,
  ) {}

  async create(dto: CreateSupplierDto): Promise<SupplierDocument> {
    const existing = await this.supplierModel.findOne({ email: dto.email });
    if (existing) throw new ConflictException('Supplier with this email already exists');
    return new this.supplierModel(dto).save();
  }

  async findAll(paginationDto: PaginationDto & { status?: string }) {
    const { page = 1, limit = 10, search, status } = paginationDto;
    const skip = (page - 1) * limit;
    const filter: any = {};
    if (search) {
      filter.$or = [
        { companyName: { $regex: search, $options: 'i' } },
        { contactPerson: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    if (status) filter.status = status;

    const [suppliers, total] = await Promise.all([
      this.supplierModel.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
      this.supplierModel.countDocuments(filter),
    ]);
    return { suppliers, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findById(id: string): Promise<SupplierDocument> {
    const supplier = await this.supplierModel.findById(id);
    if (!supplier) throw new NotFoundException('Supplier not found');
    return supplier;
  }

  async update(id: string, dto: UpdateSupplierDto): Promise<SupplierDocument> {
    const supplier = await this.supplierModel.findByIdAndUpdate(id, dto, { returnDocument: 'after' });
    if (!supplier) throw new NotFoundException('Supplier not found');
    return supplier;
  }

  async deactivate(id: string, reason: string): Promise<SupplierDocument> {
    const supplier = await this.supplierModel.findByIdAndUpdate(
      id,
      { status: 'inactive', deactivationReason: reason },
      { returnDocument: 'after' },
    );
    if (!supplier) throw new NotFoundException('Supplier not found');

    await this.emailService.sendEmail(
      supplier.email,
      'JITMaster - Supplier Account Deactivated',
      `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Roboto,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:40px 20px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 6px rgba(0,0,0,0.05);">
<tr><td style="background:linear-gradient(135deg,#dc2626,#b91c1c);padding:32px 40px;text-align:center;">
<span style="color:#fff;font-size:24px;font-weight:700;">JITMaster</span>
<p style="color:rgba(255,255,255,0.85);font-size:13px;margin:8px 0 0 0;">Supplier Account Deactivated</p>
</td></tr>
<tr><td style="padding:32px 40px;">
<p style="color:#1e293b;font-size:16px;margin:0 0 8px 0;">Hello <strong>${supplier.contactPerson}</strong>,</p>
<p style="color:#64748b;font-size:14px;margin:0 0 24px 0;line-height:1.6;">
The supplier account for <strong>${supplier.companyName}</strong> has been deactivated by an administrator. You will not receive new purchase orders until it is reactivated.
</p>
<table cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 24px 0;">
<tr><td style="background:#fef2f2;border:1px solid #fecaca;border-radius:12px;padding:16px 20px;">
<p style="color:#991b1b;font-size:12px;font-weight:600;margin:0 0 4px 0;text-transform:uppercase;">Reason</p>
<p style="color:#7f1d1d;font-size:14px;margin:0;line-height:1.5;">${reason}</p>
</td></tr>
</table>
<p style="color:#94a3b8;font-size:13px;margin:0;">If you believe this is a mistake, please contact the purchasing team.</p>
</td></tr>
<tr><td style="background:#f8fafc;padding:24px 40px;border-top:1px solid #e2e8f0;">
<p style="color:#94a3b8;font-size:12px;margin:0;text-align:center;">
This is an automated message from JITMaster Inventory System.
</p></td></tr>
</table>
</td></tr></table>
</body></html>`,
    );

    return supplier;
  }

  async activate(id: string): Promise<SupplierDocument> {
    const supplier = await this.supplierModel.findByIdAndUpdate(
      id,
      { status: 'active', deactivationReason: '' },
      { returnDocument: 'after' },
    );
    if (!supplier) throw new NotFoundException('Supplier not found');

    await this.emailService.sendEmail(
      supplier.email,
      'JITMaster - Supplier Account Reactivated',
      `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Roboto,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:40px 20px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 6px rgba(0,0,0,0.05);">
<tr><td style="background:linear-gradient(135deg,#16a34a,#15803d);padding:32px 40px;text-align:center;">
<span style="color:#fff;font-size:24px;font-weight:700;">JITMaster</span>
<p style="color:rgba(255,255,255,0.85);font-size:13px;margin:8px 0 0 0;">Supplier Account Reactivated</p>
</td></tr>
<tr><td style="padding:32px 40px;">
<p style="color:#1e293b;font-size:16px;margin:0 0 8px 0;">Hello <strong>${supplier.contactPerson}</strong>,</p>
<p style="color:#64748b;font-size:14px;margin:0 0 24px 0;line-height:1.6;">
Good news — the supplier account for <strong>${supplier.companyName}</strong> has been reactivated. You may now receive purchase orders again.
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

    return supplier;
  }
}
