import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Sale, SaleDocument } from './schemas/sale.schema';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SaleStatus, StockTransactionType } from '../../common/enums';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { StockTransaction, StockTransactionDocument } from '../stock/schemas/stock-transaction.schema';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SalesService {
  constructor(
    @InjectModel(Sale.name) private saleModel: Model<SaleDocument>,
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
    @InjectModel(StockTransaction.name) private txModel: Model<StockTransactionDocument>,
    private eventEmitter: EventEmitter2,
  ) {}

  private async generateInvoiceNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const count = await this.saleModel.countDocuments({ invoiceNumber: { $regex: `^INV-${year}` } });
    return `INV-${year}-${String(count + 1).padStart(5, '0')}`;
  }

  async createSale(dto: CreateSaleDto, cashierId: string) {
    if (!dto.items?.length) throw new BadRequestException('At least one item is required');

    const saleItems: any[] = [];
    let subtotal = 0;
    let discountTotal = 0;

    for (const item of dto.items) {
      const product = await this.productModel.findById(item.productId);
      if (!product || !product.isActive) throw new BadRequestException(`Product not found: ${item.productId}`);
      if (product.currentQuantity < item.quantity) {
        throw new BadRequestException(`Insufficient stock for ${product.name}. Available: ${product.currentQuantity}, Requested: ${item.quantity}`);
      }

      const discount = item.discount || 0;
      const lineTotal = (product.unitPrice * item.quantity) - discount;

      saleItems.push({
        productId: product._id,
        productName: product.name,
        sku: product.sku,
        quantity: item.quantity,
        unitPrice: product.unitPrice,
        discount,
        lineTotal,
      });

      subtotal += product.unitPrice * item.quantity;
      discountTotal += discount;
    }

    const grandTotal = subtotal - discountTotal;
    const paidAmount = dto.payments.reduce((sum, p) => sum + p.amount, 0);

    if (paidAmount < grandTotal) {
      throw new BadRequestException(`Insufficient payment. Total: ${grandTotal}, Paid: ${paidAmount}`);
    }

    const invoiceNumber = await this.generateInvoiceNumber();

    const sale = await this.saleModel.create({
      invoiceNumber,
      items: saleItems,
      subtotal,
      discountTotal,
      taxAmount: 0,
      grandTotal,
      payments: dto.payments,
      paidAmount,
      changeAmount: paidAmount - grandTotal,
      customerName: dto.customerName,
      customerPhone: dto.customerPhone,
      status: SaleStatus.COMPLETED,
      cashierId: new Types.ObjectId(cashierId),
      notes: dto.notes,
    });

    for (const item of saleItems) {
      const product = await this.productModel.findOneAndUpdate(
        { _id: item.productId, currentQuantity: { $gte: item.quantity } },
        { $inc: { currentQuantity: -item.quantity } },
        { returnDocument: 'after' },
      );
      if (!product) continue;
      const previousQuantity = product.currentQuantity + item.quantity;

      const year = new Date().getFullYear();
      const txCount = await this.txModel.countDocuments({ referenceNumber: { $regex: `^SO-${year}` } });
      await this.txModel.create({
        type: StockTransactionType.STOCK_OUT,
        productId: item.productId,
        quantity: item.quantity,
        previousQuantity,
        newQuantity: product.currentQuantity,
        reason: 'pos-sale',
        referenceNumber: `SO-${year}-${String(txCount + 1).padStart(4, '0')}`,
        remarks: `POS Sale ${invoiceNumber}`,
        performedBy: new Types.ObjectId(cashierId),
        date: new Date(),
      });

      this.eventEmitter.emit('stock.demand-record', {
        productId: item.productId.toString(),
        quantity: item.quantity,
        category: product.category,
      });

      if (product.currentQuantity === 0) {
        this.eventEmitter.emit('stock.out-of-stock', { product });
      } else if (product.currentQuantity <= product.reorderLevel) {
        this.eventEmitter.emit('stock.low-stock', { product });
      }
    }

    return sale;
  }

  async findAll(paginationDto: PaginationDto & { status?: string; cashierId?: string; startDate?: string; endDate?: string }) {
    const { page = 1, limit = 10, search, status, cashierId, startDate, endDate } = paginationDto;
    const skip = (page - 1) * limit;
    const filter: any = {};
    if (status) filter.status = status;
    if (cashierId) filter.cashierId = new Types.ObjectId(cashierId);
    if (search) filter.$or = [
      { invoiceNumber: { $regex: search, $options: 'i' } },
      { customerName: { $regex: search, $options: 'i' } },
      { customerPhone: { $regex: search, $options: 'i' } },
    ];
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate + 'T23:59:59.999Z');
    }

    const [sales, total] = await Promise.all([
      this.saleModel.find(filter).populate('cashierId', 'firstName lastName').skip(skip).limit(limit).sort({ createdAt: -1 }),
      this.saleModel.countDocuments(filter),
    ]);
    return { sales, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findById(id: string) {
    const sale = await this.saleModel.findById(id).populate('cashierId', 'firstName lastName email');
    if (!sale) throw new NotFoundException('Sale not found');
    return sale;
  }

  async voidSale(id: string, voidReason: string, userId: string) {
    const sale = await this.saleModel.findById(id);
    if (!sale) throw new NotFoundException('Sale not found');
    if (sale.status !== SaleStatus.COMPLETED) throw new BadRequestException('Only completed sales can be voided');

    for (const item of sale.items) {
      await this.productModel.findByIdAndUpdate(
        item.productId,
        { $inc: { currentQuantity: item.quantity } },
      );
    }

    sale.status = SaleStatus.VOIDED;
    sale.voidReason = voidReason;
    sale.voidedBy = new Types.ObjectId(userId);
    await sale.save();
    return sale;
  }

  async getStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [todayStats, paymentBreakdown, recentSales] = await Promise.all([
      this.saleModel.aggregate([
        { $match: { createdAt: { $gte: today, $lt: tomorrow }, status: SaleStatus.COMPLETED } },
        { $group: { _id: null, totalRevenue: { $sum: '$grandTotal' }, salesCount: { $sum: 1 }, itemsSold: { $sum: { $size: '$items' } } } },
      ]),
      this.saleModel.aggregate([
        { $match: { createdAt: { $gte: today, $lt: tomorrow }, status: SaleStatus.COMPLETED } },
        { $unwind: '$payments' },
        { $group: { _id: '$payments.method', total: { $sum: '$payments.amount' }, count: { $sum: 1 } } },
      ]),
      this.saleModel.find({ status: SaleStatus.COMPLETED }).sort({ createdAt: -1 }).limit(5).populate('cashierId', 'firstName lastName'),
    ]);

    const todayReturns = await this.saleModel.countDocuments({ createdAt: { $gte: today, $lt: tomorrow }, status: { $in: [SaleStatus.RETURNED, SaleStatus.PARTIALLY_RETURNED] } });

    return {
      today: todayStats[0] || { totalRevenue: 0, salesCount: 0, itemsSold: 0 },
      todayReturns,
      paymentBreakdown,
      recentSales,
    };
  }
}
