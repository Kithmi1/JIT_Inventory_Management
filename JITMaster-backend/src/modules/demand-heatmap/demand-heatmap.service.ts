import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { OnEvent } from '@nestjs/event-emitter';
import { DemandRecord, DemandRecordDocument } from './schemas/demand-record.schema';

@Injectable()
export class DemandHeatmapService {
  constructor(
    @InjectModel(DemandRecord.name) private demandModel: Model<DemandRecordDocument>,
  ) {}

  async createRecord(productId: string, quantity: number, category: string) {
    const now = new Date();
    return this.demandModel.create({
      productId: new Types.ObjectId(productId),
      quantity,
      date: now,
      dayOfWeek: now.getDay(),
      weekOfYear: Math.ceil((now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) / (7 * 24 * 60 * 60 * 1000)),
      month: now.getMonth() + 1,
      year: now.getFullYear(),
      hour: now.getHours(),
      category,
    });
  }

  @OnEvent('stock.demand-record')
  async handleDemandEvent(payload: { productId: string; quantity: number; category: string }) {
    await this.createRecord(payload.productId, payload.quantity, payload.category);
  }

  async getByDayOfWeek(year?: number) {
    const match: any = {};
    if (year) match.year = year;
    return this.demandModel.aggregate([
      ...(Object.keys(match).length ? [{ $match: match }] : []),
      { $group: { _id: '$dayOfWeek', totalQuantity: { $sum: '$quantity' }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);
  }

  async getByHour(year?: number) {
    const match: any = {};
    if (year) match.year = year;
    return this.demandModel.aggregate([
      ...(Object.keys(match).length ? [{ $match: match }] : []),
      { $group: { _id: '$hour', totalQuantity: { $sum: '$quantity' }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);
  }

  async getByProduct(limit = 10) {
    return this.demandModel.aggregate([
      { $group: { _id: '$productId', totalQuantity: { $sum: '$quantity' }, count: { $sum: 1 } } },
      { $sort: { totalQuantity: -1 } },
      { $limit: limit },
      { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'product' } },
      { $unwind: '$product' },
      { $project: { totalQuantity: 1, count: 1, 'product.name': 1, 'product.sku': 1, 'product.category': 1 } },
    ]);
  }

  async getByCategory() {
    return this.demandModel.aggregate([
      { $group: { _id: '$category', totalQuantity: { $sum: '$quantity' }, count: { $sum: 1 } } },
      { $sort: { totalQuantity: -1 } },
    ]);
  }

  async getMonthlyTrends(months = 12) {
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);
    return this.demandModel.aggregate([
      { $match: { date: { $gte: startDate } } },
      { $group: { _id: { year: '$year', month: '$month' }, totalQuantity: { $sum: '$quantity' }, count: { $sum: 1 } } },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);
  }

  async getHeatmapGrid() {
    return this.demandModel.aggregate([
      { $group: { _id: { day: '$dayOfWeek', hour: '$hour' }, totalQuantity: { $sum: '$quantity' } } },
      { $sort: { '_id.day': 1, '_id.hour': 1 } },
    ]);
  }
}
