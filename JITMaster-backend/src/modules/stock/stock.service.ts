import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  StockTransaction,
  StockTransactionDocument,
} from './schemas/stock-transaction.schema';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { StockInDto } from './dto/stock-in.dto';
import { StockOutDto } from './dto/stock-out.dto';
import { StockTransactionType } from '../../common/enums';
import { PaginationDto } from '../../common/dto/pagination.dto';

@Injectable()
export class StockService {
  constructor(
    @InjectModel(StockTransaction.name)
    private transactionModel: Model<StockTransactionDocument>,
    @InjectModel(Product.name)
    private productModel: Model<ProductDocument>,
    private eventEmitter: EventEmitter2,
  ) {}

  private async generateRefNumber(type: StockTransactionType): Promise<string> {
    const prefix = type === StockTransactionType.STOCK_IN ? 'SI' : 'SO';
    const year = new Date().getFullYear();
    const count = await this.transactionModel.countDocuments({
      referenceNumber: { $regex: `^${prefix}-${year}` },
    });
    return `${prefix}-${year}-${String(count + 1).padStart(4, '0')}`;
  }

  async stockIn(dto: StockInDto, userId: string) {
    const product = await this.productModel.findById(dto.productId);
    if (!product || !product.isActive) {
      throw new NotFoundException('Product not found');
    }

    const previousQuantity = product.currentQuantity;
    const newQuantity = previousQuantity + dto.quantity;

    product.currentQuantity = newQuantity;
    await product.save();

    const referenceNumber = await this.generateRefNumber(
      StockTransactionType.STOCK_IN,
    );

    const transaction = await this.transactionModel.create({
      type: StockTransactionType.STOCK_IN,
      productId: new Types.ObjectId(dto.productId),
      quantity: dto.quantity,
      previousQuantity,
      newQuantity,
      supplierId: dto.supplierId
        ? new Types.ObjectId(dto.supplierId)
        : undefined,
      referenceNumber,
      remarks: dto.remarks,
      performedBy: new Types.ObjectId(userId),
      date: new Date(dto.date),
    });

    return {
      transaction,
      product: {
        id: product._id,
        name: product.name,
        previousQuantity,
        newQuantity,
      },
    };
  }

  async stockOut(dto: StockOutDto, userId: string) {
    const product = await this.productModel.findById(dto.productId);
    if (!product || !product.isActive) {
      throw new NotFoundException('Product not found');
    }

    if (product.currentQuantity < dto.quantity) {
      throw new BadRequestException(
        `Insufficient stock. Available: ${product.currentQuantity}, Requested: ${dto.quantity}`,
      );
    }

    const previousQuantity = product.currentQuantity;
    const newQuantity = previousQuantity - dto.quantity;

    product.currentQuantity = newQuantity;
    await product.save();

    const referenceNumber = await this.generateRefNumber(
      StockTransactionType.STOCK_OUT,
    );

    const transaction = await this.transactionModel.create({
      type: StockTransactionType.STOCK_OUT,
      productId: new Types.ObjectId(dto.productId),
      quantity: dto.quantity,
      previousQuantity,
      newQuantity,
      reason: dto.reason,
      referenceNumber,
      remarks: dto.remarks,
      performedBy: new Types.ObjectId(userId),
      date: new Date(dto.date),
    });

    this.eventEmitter.emit('stock.demand-record', {
      productId: dto.productId,
      quantity: dto.quantity,
      category: product.category,
    });

    if (newQuantity === 0) {
      this.eventEmitter.emit('stock.out-of-stock', {
        product,
        transaction,
      });
    } else if (newQuantity <= product.reorderLevel) {
      this.eventEmitter.emit('stock.low-stock', {
        product,
        transaction,
      });
    }

    return {
      transaction,
      product: {
        id: product._id,
        name: product.name,
        previousQuantity,
        newQuantity,
      },
    };
  }

  async getTransactions(
    paginationDto: PaginationDto & {
      type?: string;
      category?: string;
      productId?: string;
      startDate?: string;
      endDate?: string;
    },
  ) {
    const {
      page = 1,
      limit = 10,
      search,
      type,
      category,
      productId,
      startDate,
      endDate,
    } = paginationDto;
    const skip = (page - 1) * limit;

    const pipeline: any[] = [];

    // Early match on indexed fields before expensive $lookup joins
    const earlyMatchStage: any = {};
    if (type) earlyMatchStage.type = type;
    if (productId) earlyMatchStage.productId = new Types.ObjectId(productId);
    if (startDate || endDate) {
      earlyMatchStage.date = {};
      if (startDate) earlyMatchStage.date.$gte = new Date(startDate);
      if (endDate) earlyMatchStage.date.$lte = new Date(endDate);
    }
    if (Object.keys(earlyMatchStage).length > 0) {
      pipeline.push({ $match: earlyMatchStage });
    }

    pipeline.push(
      { $lookup: { from: 'products', localField: 'productId', foreignField: '_id', as: 'product' } },
      { $unwind: '$product' },
      { $lookup: { from: 'users', localField: 'performedBy', foreignField: '_id', as: 'user' } },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
    );

    // Late match for fields that require joined data
    const lateMatchStage: any = {};
    if (category) lateMatchStage['product.category'] = category;
    if (search) {
      lateMatchStage.$or = [
        { 'product.name': { $regex: search, $options: 'i' } },
        { referenceNumber: { $regex: search, $options: 'i' } },
      ];
    }
    if (Object.keys(lateMatchStage).length > 0) {
      pipeline.push({ $match: lateMatchStage });
    }

    const countPipeline = [...pipeline, { $count: 'total' }];

    pipeline.push(
      { $sort: { date: -1, createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
      {
        $project: {
          _id: 1,
          type: 1,
          quantity: 1,
          previousQuantity: 1,
          newQuantity: 1,
          reason: 1,
          referenceNumber: 1,
          remarks: 1,
          date: 1,
          createdAt: 1,
          'product._id': 1,
          'product.name': 1,
          'product.sku': 1,
          'product.category': 1,
          'user.firstName': 1,
          'user.lastName': 1,
        },
      },
    );

    const [transactions, countResult] = await Promise.all([
      this.transactionModel.aggregate(pipeline),
      this.transactionModel.aggregate(countPipeline),
    ]);

    const total = countResult[0]?.total || 0;

    return {
      transactions,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getTransactionById(id: string) {
    const transaction = await this.transactionModel
      .findById(id)
      .populate('productId', 'name sku category')
      .populate('performedBy', 'firstName lastName')
      .populate('supplierId', 'companyName');
    if (!transaction) throw new NotFoundException('Transaction not found');
    return transaction;
  }

  async getTransactionStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [stats] = await this.transactionModel.aggregate([
      { $match: { date: { $gte: today } } },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' },
        },
      },
    ]);

    const allTimeStats = await this.transactionModel.aggregate([
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' },
        },
      },
    ]);

    return { today: stats || [], allTime: allTimeStats };
  }
}
