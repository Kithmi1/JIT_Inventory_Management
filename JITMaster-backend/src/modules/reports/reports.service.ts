import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { StockTransaction, StockTransactionDocument } from '../stock/schemas/stock-transaction.schema';
import { Supplier, SupplierDocument } from '../suppliers/schemas/supplier.schema';
import { PurchaseOrder, PurchaseOrderDocument } from '../purchase-orders/schemas/purchase-order.schema';

@Injectable()
export class ReportsService {
  constructor(
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
    @InjectModel(StockTransaction.name) private txModel: Model<StockTransactionDocument>,
    @InjectModel(Supplier.name) private supplierModel: Model<SupplierDocument>,
    @InjectModel(PurchaseOrder.name) private poModel: Model<PurchaseOrderDocument>,
  ) {}

  async getInventoryReport() {
    const products = await this.productModel.find({ isActive: true })
      .populate('supplierId', 'companyName')
      .sort({ category: 1, name: 1 });

    const summary = await this.productModel.aggregate([
      { $match: { isActive: true } },
      { $group: {
        _id: null,
        totalProducts: { $sum: 1 },
        totalQuantity: { $sum: '$currentQuantity' },
        totalValue: { $sum: { $multiply: ['$currentQuantity', '$unitPrice'] } },
        avgPrice: { $avg: '$unitPrice' },
      }},
    ]);

    return { products, summary: summary[0] || {} };
  }

  async getFastSlowMoving(days = 30) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const movement = await this.txModel.aggregate([
      { $match: { type: 'stock-out', date: { $gte: since } } },
      { $group: { _id: '$productId', totalOut: { $sum: '$quantity' }, txCount: { $sum: 1 } } },
      { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'product' } },
      { $unwind: '$product' },
      { $match: { 'product.isActive': true } },
      { $project: { totalOut: 1, txCount: 1, 'product.name': 1, 'product.sku': 1, 'product.category': 1, 'product.currentQuantity': 1 } },
      { $sort: { totalOut: -1 } },
    ]);

    const allProducts = await this.productModel.find({ isActive: true }).select('_id name sku category currentQuantity');
    const movedIds = new Set(movement.map((m) => m._id.toString()));
    const noMovement = allProducts.filter((p) => !movedIds.has(p._id.toString()));

    return {
      fastMoving: movement.slice(0, 10),
      slowMoving: [...movement.slice(-10).reverse(), ...noMovement.slice(0, 10).map((p) => ({
        _id: p._id, totalOut: 0, txCount: 0, product: { name: p.name, sku: p.sku, category: p.category, currentQuantity: p.currentQuantity },
      }))].slice(0, 10),
      period: `Last ${days} days`,
    };
  }

  async getStockValuation() {
    return this.productModel.aggregate([
      { $match: { isActive: true } },
      { $group: {
        _id: '$category',
        productCount: { $sum: 1 },
        totalQuantity: { $sum: '$currentQuantity' },
        totalValue: { $sum: { $multiply: ['$currentQuantity', '$unitPrice'] } },
      }},
      { $sort: { totalValue: -1 } },
    ]);
  }

  async getSupplierPerformance() {
    const suppliers = await this.supplierModel.find({ status: 'active' });
    const performance: any[] = [];

    for (const supplier of suppliers) {
      const orders = await this.poModel.find({ supplierId: supplier._id });
      const delivered = orders.filter((o) => o.status === 'delivered');
      const totalOrders = orders.length;
      const totalDelivered = delivered.length;
      const totalValue = orders.reduce((s, o) => s + (o.totalAmount || 0), 0);

      const onTimeDeliveries = delivered.filter((o) =>
        o.expectedDeliveryDate && o.actualDeliveryDate && o.actualDeliveryDate <= o.expectedDeliveryDate,
      ).length;

      performance.push({
        supplier: { _id: supplier._id, companyName: supplier.companyName, rating: supplier.rating },
        totalOrders,
        totalDelivered,
        totalValue,
        onTimeRate: totalDelivered > 0 ? Math.round((onTimeDeliveries / totalDelivered) * 100) : 0,
      });
    }

    return performance.sort((a, b) => b.totalOrders - a.totalOrders);
  }
}
