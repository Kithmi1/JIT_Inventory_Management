import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { StockTransaction, StockTransactionDocument } from '../stock/schemas/stock-transaction.schema';
import { PurchaseRequest, PurchaseRequestDocument } from '../purchase-requests/schemas/purchase-request.schema';
import { PurchaseOrder, PurchaseOrderDocument } from '../purchase-orders/schemas/purchase-order.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { Supplier, SupplierDocument } from '../suppliers/schemas/supplier.schema';

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
    @InjectModel(StockTransaction.name) private txModel: Model<StockTransactionDocument>,
    @InjectModel(PurchaseRequest.name) private prModel: Model<PurchaseRequestDocument>,
    @InjectModel(PurchaseOrder.name) private poModel: Model<PurchaseOrderDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Supplier.name) private supplierModel: Model<SupplierDocument>,
  ) {}

  async getAdminStats() {
    const [productStats, userCount, supplierCount, prStats, poStats, recentTx, monthlyTx] = await Promise.all([
      this.productModel.aggregate([
        { $match: { isActive: true } },
        { $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalValue: { $sum: { $multiply: ['$currentQuantity', '$unitPrice'] } },
          lowStock: { $sum: { $cond: [{ $and: [{ $gt: ['$currentQuantity', 0] }, { $lte: ['$currentQuantity', '$reorderLevel'] }] }, 1, 0] } },
          outOfStock: { $sum: { $cond: [{ $eq: ['$currentQuantity', 0] }, 1, 0] } },
        }},
      ]),
      this.userModel.countDocuments({ isActive: true }),
      this.supplierModel.countDocuments({ status: 'active' }),
      this.prModel.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      this.poModel.aggregate([{ $group: { _id: '$status', count: { $sum: 1 }, total: { $sum: '$totalAmount' } } }]),
      this.txModel.aggregate([
        { $sort: { date: -1 } }, { $limit: 10 },
        { $lookup: { from: 'products', localField: 'productId', foreignField: '_id', as: 'product' } },
        { $unwind: '$product' },
        { $project: { type: 1, quantity: 1, date: 1, referenceNumber: 1, 'product.name': 1, 'product.category': 1 } },
      ]),
      this.txModel.aggregate([
        { $match: { date: { $gte: new Date(new Date().setMonth(new Date().getMonth() - 6)) } } },
        { $group: {
          _id: { month: { $month: '$date' }, year: { $year: '$date' }, type: '$type' },
          count: { $sum: 1 }, totalQty: { $sum: '$quantity' },
        }},
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
    ]);

    const ps = productStats[0] || { totalProducts: 0, totalValue: 0, lowStock: 0, outOfStock: 0 };
    const categoryData = await this.productModel.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 }, value: { $sum: { $multiply: ['$currentQuantity', '$unitPrice'] } } } },
    ]);

    return {
      products: ps, userCount, supplierCount,
      purchaseRequests: prStats.reduce((a: any, s: any) => ({ ...a, [s._id]: s.count }), {}),
      purchaseOrders: poStats.reduce((a: any, s: any) => ({ ...a, [s._id]: { count: s.count, total: s.total } }), {}),
      recentTransactions: recentTx,
      monthlyTransactions: monthlyTx,
      categoryBreakdown: categoryData,
    };
  }

  async getStockMaintainerStats() {
    const [productStats, recentTx] = await Promise.all([
      this.productModel.aggregate([
        { $match: { isActive: true } },
        { $group: {
          _id: null, totalProducts: { $sum: 1 },
          totalValue: { $sum: { $multiply: ['$currentQuantity', '$unitPrice'] } },
          lowStock: { $sum: { $cond: [{ $and: [{ $gt: ['$currentQuantity', 0] }, { $lte: ['$currentQuantity', '$reorderLevel'] }] }, 1, 0] } },
          outOfStock: { $sum: { $cond: [{ $eq: ['$currentQuantity', 0] }, 1, 0] } },
        }},
      ]),
      this.txModel.aggregate([
        { $sort: { date: -1 } }, { $limit: 5 },
        { $lookup: { from: 'products', localField: 'productId', foreignField: '_id', as: 'product' } },
        { $unwind: '$product' },
        { $project: { type: 1, quantity: 1, date: 1, referenceNumber: 1, 'product.name': 1 } },
      ]),
    ]);
    return { products: productStats[0] || {}, recentTransactions: recentTx };
  }
}
