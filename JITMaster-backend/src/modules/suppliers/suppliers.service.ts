import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Supplier, SupplierDocument } from './schemas/supplier.schema';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';

@Injectable()
export class SuppliersService {
  constructor(@InjectModel(Supplier.name) private supplierModel: Model<SupplierDocument>) {}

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

  async remove(id: string): Promise<SupplierDocument> {
    const supplier = await this.supplierModel.findByIdAndUpdate(id, { status: 'inactive' }, { returnDocument: 'after' });
    if (!supplier) throw new NotFoundException('Supplier not found');
    return supplier;
  }
}
