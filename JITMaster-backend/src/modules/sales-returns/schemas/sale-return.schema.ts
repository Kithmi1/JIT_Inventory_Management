import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ _id: false })
export class ReturnItem {
  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  productId: Types.ObjectId;

  @Prop({ required: true })
  productName: string;

  @Prop({ required: true, min: 1 })
  quantity: number;

  @Prop({ required: true, min: 0 })
  unitPrice: number;

  @Prop({ required: true, min: 0 })
  lineTotal: number;
}

@Schema({ timestamps: true })
export class SaleReturn {
  @Prop({ required: true, unique: true })
  returnNumber: string;

  @Prop({ type: Types.ObjectId, ref: 'Sale', required: true })
  saleId: Types.ObjectId;

  @Prop({ required: true })
  originalInvoiceNumber: string;

  @Prop({ type: [ReturnItem], required: true })
  items: ReturnItem[];

  @Prop({ required: true, min: 0 })
  returnTotal: number;

  @Prop({ required: true })
  refundMethod: string;

  @Prop({ required: true })
  reason: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  processedBy: Types.ObjectId;

  @Prop({ enum: ['pending', 'completed'], default: 'completed' })
  status: string;
}

export type SaleReturnDocument = SaleReturn & Document;
export const SaleReturnSchema = SchemaFactory.createForClass(SaleReturn);
SaleReturnSchema.index({ saleId: 1 });
SaleReturnSchema.index({ createdAt: -1 });
