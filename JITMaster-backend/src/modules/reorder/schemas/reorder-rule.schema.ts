import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class ReorderRule {
  @Prop({ type: Types.ObjectId, ref: 'Product', required: true, unique: true })
  productId: Types.ObjectId;

  @Prop({ required: true, min: 0 })
  minStockLevel: number;

  @Prop({ required: true, min: 0 })
  reorderPoint: number;

  @Prop({ required: true, min: 1 })
  reorderQuantity: number;

  @Prop({ min: 0 })
  maxStockLevel: number;

  @Prop({ default: 7 })
  leadTimeDays: number;

  @Prop({ default: false })
  autoCreatePurchaseRequest: boolean;

  @Prop({ type: Types.ObjectId, ref: 'Supplier' })
  preferredSupplierId: Types.ObjectId;

  @Prop({ default: true })
  isActive: boolean;

  @Prop()
  lastCheckedAt: Date;
}

export type ReorderRuleDocument = ReorderRule & Document;
export const ReorderRuleSchema = SchemaFactory.createForClass(ReorderRule);
