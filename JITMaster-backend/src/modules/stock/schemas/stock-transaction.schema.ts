import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { StockTransactionType } from '../../../common/enums';

@Schema({ timestamps: true })
export class StockTransaction {
  @Prop({ required: true, enum: StockTransactionType })
  type: StockTransactionType;

  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  productId: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  quantity: number;

  @Prop({ required: true })
  previousQuantity: number;

  @Prop({ required: true })
  newQuantity: number;

  @Prop()
  reason: string;

  @Prop({ type: Types.ObjectId, ref: 'Supplier' })
  supplierId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PurchaseOrder' })
  purchaseOrderId: Types.ObjectId;

  @Prop({ required: true, unique: true })
  referenceNumber: string;

  @Prop()
  remarks: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  performedBy: Types.ObjectId;

  @Prop({ required: true })
  date: Date;
}

export type StockTransactionDocument = StockTransaction & Document;
export const StockTransactionSchema =
  SchemaFactory.createForClass(StockTransaction);

StockTransactionSchema.index({ productId: 1 });
StockTransactionSchema.index({ type: 1 });
StockTransactionSchema.index({ date: -1 });
StockTransactionSchema.index({ performedBy: 1 });
