import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PurchaseOrder, PurchaseOrderDocument } from './schemas/purchase-order.schema';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { StockTransaction, StockTransactionDocument } from '../stock/schemas/stock-transaction.schema';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import { PurchaseOrderStatus, StockTransactionType } from '../../common/enums';
import { PaginationDto } from '../../common/dto/pagination.dto';

@Injectable()
export class PurchaseOrdersService {
  constructor(
    @InjectModel(PurchaseOrder.name) private poModel: Model<PurchaseOrderDocument>,
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
    @InjectModel(StockTransaction.name) private txModel: Model<StockTransactionDocument>,
    private eventEmitter: EventEmitter2,
  ) {}

  private async generateNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const count = await this.poModel.countDocuments({ orderNumber: { $regex: `^PO-${year}` } });
    return `PO-${year}-${String(count + 1).padStart(4, '0')}`;
  }

  async create(dto: CreatePurchaseOrderDto, userId: string) {
    const orderNumber = await this.generateNumber();
    const items = dto.items.map((item) => ({
      productId: new Types.ObjectId(item.productId),
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      totalPrice: item.quantity * item.unitPrice,
    }));
    const totalAmount = items.reduce((sum, i) => sum + i.totalPrice, 0);

    return this.poModel.create({
      orderNumber,
      supplierId: new Types.ObjectId(dto.supplierId),
      items,
      totalAmount,
      purchaseRequestId: dto.purchaseRequestId ? new Types.ObjectId(dto.purchaseRequestId) : undefined,
      expectedDeliveryDate: dto.expectedDeliveryDate ? new Date(dto.expectedDeliveryDate) : undefined,
      notes: dto.notes,
      createdBy: new Types.ObjectId(userId),
    });
  }

  async findAll(paginationDto: PaginationDto & { status?: string; supplierId?: string }) {
    const { page = 1, limit = 10, search, status, supplierId } = paginationDto;
    const skip = (page - 1) * limit;
    const filter: any = {};
    if (status) filter.status = status;
    if (supplierId) filter.supplierId = new Types.ObjectId(supplierId);
    if (search) filter.orderNumber = { $regex: search, $options: 'i' };

    const [orders, total] = await Promise.all([
      this.poModel.find(filter)
        .populate('supplierId', 'companyName contactPerson email phone')
        .populate('createdBy', 'firstName lastName')
        .populate('items.productId', 'name sku')
        .skip(skip).limit(limit).sort({ createdAt: -1 }),
      this.poModel.countDocuments(filter),
    ]);
    return { orders, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findById(id: string) {
    const order = await this.poModel.findById(id)
      .populate('supplierId', 'companyName contactPerson email phone address')
      .populate('createdBy', 'firstName lastName email')
      .populate('approvedBy', 'firstName lastName')
      .populate('items.productId', 'name sku category unit')
      .populate('purchaseRequestId');
    if (!order) throw new NotFoundException('Purchase order not found');
    return order;
  }

  async updateStatus(id: string, status: PurchaseOrderStatus, userId: string) {
    const order = await this.poModel.findById(id);
    if (!order) throw new NotFoundException('Purchase order not found');

    const validTransitions: Record<string, PurchaseOrderStatus[]> = {
      [PurchaseOrderStatus.DRAFT]: [PurchaseOrderStatus.SENT, PurchaseOrderStatus.CANCELLED],
      [PurchaseOrderStatus.SENT]: [PurchaseOrderStatus.CONFIRMED, PurchaseOrderStatus.CANCELLED],
      [PurchaseOrderStatus.CONFIRMED]: [PurchaseOrderStatus.SHIPPED, PurchaseOrderStatus.CANCELLED],
      [PurchaseOrderStatus.SHIPPED]: [PurchaseOrderStatus.DELIVERED],
      [PurchaseOrderStatus.DELIVERED]: [],
      [PurchaseOrderStatus.CANCELLED]: [],
    };

    if (!validTransitions[order.status]?.includes(status)) {
      throw new BadRequestException(`Cannot transition from ${order.status} to ${status}`);
    }

    order.status = status;
    if (status === PurchaseOrderStatus.DELIVERED) {
      order.actualDeliveryDate = new Date();
    }
    await order.save();
    this.eventEmitter.emit('purchase-order.status-changed', { order, newStatus: status });
    return order;
  }

  async receiveOrder(id: string, userId: string) {
    const order = await this.poModel.findById(id).populate('items.productId', 'name currentQuantity');
    if (!order) throw new NotFoundException('Purchase order not found');
    if (order.status !== PurchaseOrderStatus.SHIPPED && order.status !== PurchaseOrderStatus.CONFIRMED) {
      throw new BadRequestException('Order must be shipped or confirmed to receive');
    }

    const results: any[] = [];
    for (const item of order.items) {
      const product = await this.productModel.findById(item.productId);
      if (!product) continue;

      const previousQuantity = product.currentQuantity;
      product.currentQuantity += item.quantity;
      await product.save();

      const year = new Date().getFullYear();
      const txCount = await this.txModel.countDocuments({ referenceNumber: { $regex: `^SI-${year}` } });
      const refNum = `SI-${year}-${String(txCount + 1).padStart(4, '0')}`;

      await this.txModel.create({
        type: StockTransactionType.STOCK_IN,
        productId: item.productId,
        quantity: item.quantity,
        previousQuantity,
        newQuantity: product.currentQuantity,
        supplierId: order.supplierId,
        purchaseOrderId: order._id,
        referenceNumber: refNum,
        remarks: `Auto stock-in from PO ${order.orderNumber}`,
        performedBy: new Types.ObjectId(userId),
        date: new Date(),
      });

      results.push({ product: product.name, added: item.quantity, newQty: product.currentQuantity });
    }

    order.status = PurchaseOrderStatus.DELIVERED;
    order.actualDeliveryDate = new Date();
    await order.save();

    return { order: order.orderNumber, received: results };
  }

  async getStats() {
    const stats = await this.poModel.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 }, totalAmount: { $sum: '$totalAmount' } } },
    ]);
    return stats.reduce((acc, s) => ({ ...acc, [s._id]: { count: s.count, totalAmount: s.totalAmount } }), {});
  }
}
