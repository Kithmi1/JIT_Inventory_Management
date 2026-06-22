import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { SaleStatus, PaymentMethod } from '../../../common/enums';

@Schema({ _id: false })
export class SaleItem {
  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  productId: Types.ObjectId;

  @Prop({ required: true })
  productName: string;

  @Prop({ required: true })
  sku: string;

  @Prop({ required: true, min: 1 })
  quantity: number;

  @Prop({ required: true, min: 0 })
  unitPrice: number;

  @Prop({ default: 0, min: 0 })
  discount: number;

  @Prop({ required: true, min: 0 })
  lineTotal: number;
}

@Schema({ _id: false })
export class SalePayment {
  @Prop({ required: true, enum: PaymentMethod })
  method: PaymentMethod;

  @Prop({ required: true, min: 0 })
  amount: number;

  @Prop()
  reference: string;
}

@Schema({ timestamps: true })
export class Sale {
  @Prop({ required: true, unique: true })
  invoiceNumber: string;

  @Prop({ type: [SaleItem], required: true })
  items: SaleItem[];

  @Prop({ required: true, min: 0 })
  subtotal: number;

  @Prop({ default: 0, min: 0 })
  discountTotal: number;

  @Prop({ default: 0, min: 0 })
  taxAmount: number;

  @Prop({ required: true, min: 0 })
  grandTotal: number;

  @Prop({ type: [SalePayment], required: true })
  payments: SalePayment[];

  @Prop({ default: 0 })
  paidAmount: number;

  @Prop({ default: 0 })
  changeAmount: number;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  customerId: Types.ObjectId;

  @Prop()
  customerName: string;

  @Prop()
  customerPhone: string;

  @Prop({ required: true, enum: SaleStatus, default: SaleStatus.COMPLETED })
  status: SaleStatus;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  cashierId: Types.ObjectId;

  @Prop()
  notes: string;

  @Prop()
  voidReason: string;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  voidedBy: Types.ObjectId;
}

export type SaleDocument = Sale & Document;
export const SaleSchema = SchemaFactory.createForClass(Sale);

SaleSchema.index({ cashierId: 1 });
SaleSchema.index({ status: 1 });
SaleSchema.index({ createdAt: -1 });
