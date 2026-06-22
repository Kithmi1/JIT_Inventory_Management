import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PurchaseRequest, PurchaseRequestDocument } from './schemas/purchase-request.schema';
import { CreatePurchaseRequestDto } from './dto/create-purchase-request.dto';
import { PurchaseRequestStatus } from '../../common/enums';
import { PaginationDto } from '../../common/dto/pagination.dto';

@Injectable()
export class PurchaseRequestsService {
  constructor(
    @InjectModel(PurchaseRequest.name) private prModel: Model<PurchaseRequestDocument>,
    private eventEmitter: EventEmitter2,
  ) {}

  private async generateNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const count = await this.prModel.countDocuments({ requestNumber: { $regex: `^PR-${year}` } });
    return `PR-${year}-${String(count + 1).padStart(4, '0')}`;
  }

  async create(dto: CreatePurchaseRequestDto, userId: string) {
    const requestNumber = await this.generateNumber();
    const pr = await this.prModel.create({
      ...dto,
      requestNumber,
      productId: new Types.ObjectId(dto.productId),
      requestedBy: new Types.ObjectId(userId),
      supplierId: dto.supplierId ? new Types.ObjectId(dto.supplierId) : undefined,
    });
    this.eventEmitter.emit('purchase-request.created', pr);
    return pr;
  }

  async findAll(paginationDto: PaginationDto & { status?: string; requestedBy?: string }) {
    const { page = 1, limit = 10, search, status, requestedBy } = paginationDto;
    const skip = (page - 1) * limit;
    const filter: any = {};
    if (status) filter.status = status;
    if (requestedBy && Types.ObjectId.isValid(requestedBy)) filter.requestedBy = new Types.ObjectId(requestedBy);
    if (search) filter.requestNumber = { $regex: search, $options: 'i' };

    const [requests, total] = await Promise.all([
      this.prModel.find(filter)
        .populate('productId', 'name sku category currentQuantity reorderLevel unitPrice')
        .populate('requestedBy', 'firstName lastName')
        .populate('reviewedBy', 'firstName lastName')
        .populate('supplierId', 'companyName')
        .skip(skip).limit(limit).sort({ createdAt: -1 }),
      this.prModel.countDocuments(filter),
    ]);
    return { requests, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findById(id: string) {
    const pr = await this.prModel.findById(id)
      .populate('productId', 'name sku category currentQuantity reorderLevel unitPrice')
      .populate('requestedBy', 'firstName lastName email')
      .populate('reviewedBy', 'firstName lastName')
      .populate('supplierId', 'companyName email phone');
    if (!pr) throw new NotFoundException('Purchase request not found');
    return pr;
  }

  async approve(id: string, reviewerId: string, reviewNotes?: string) {
    const pr = await this.prModel.findById(id);
    if (!pr) throw new NotFoundException('Purchase request not found');
    if (pr.status !== PurchaseRequestStatus.PENDING) {
      throw new BadRequestException(`Cannot approve a request with status: ${pr.status}`);
    }
    pr.status = PurchaseRequestStatus.APPROVED;
    pr.reviewedBy = new Types.ObjectId(reviewerId);
    pr.reviewedAt = new Date();
    pr.reviewNotes = reviewNotes || '';
    await pr.save();
    this.eventEmitter.emit('purchase-request.approved', pr);
    return pr;
  }

  async reject(id: string, reviewerId: string, reviewNotes: string) {
    const pr = await this.prModel.findById(id);
    if (!pr) throw new NotFoundException('Purchase request not found');
    if (pr.status !== PurchaseRequestStatus.PENDING) {
      throw new BadRequestException(`Cannot reject a request with status: ${pr.status}`);
    }
    pr.status = PurchaseRequestStatus.REJECTED;
    pr.reviewedBy = new Types.ObjectId(reviewerId);
    pr.reviewedAt = new Date();
    pr.reviewNotes = reviewNotes;
    await pr.save();
    this.eventEmitter.emit('purchase-request.rejected', pr);
    return pr;
  }

  async cancel(id: string, userId: string) {
    const pr = await this.prModel.findById(id);
    if (!pr) throw new NotFoundException('Purchase request not found');
    if (pr.requestedBy.toString() !== userId) {
      throw new BadRequestException('You can only cancel your own requests');
    }
    if (pr.status !== PurchaseRequestStatus.PENDING) {
      throw new BadRequestException('Only pending requests can be cancelled');
    }
    pr.status = PurchaseRequestStatus.CANCELLED;
    await pr.save();
    return pr;
  }

  async getStats() {
    const stats = await this.prModel.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    return stats.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {});
  }
}
