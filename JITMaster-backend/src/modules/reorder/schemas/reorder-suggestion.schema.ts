import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class ReorderSuggestion {
  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  productId: Types.ObjectId;

  @Prop({ required: true })
  currentQuantity: number;

  @Prop({ required: true })
  reorderPoint: number;

  @Prop({ required: true })
  suggestedQuantity: number;

  @Prop({ type: Types.ObjectId, ref: 'Supplier' })
  suggestedSupplierId: Types.ObjectId;

  @Prop({ min: 0 })
  estimatedCost: number;

  @Prop({ enum: ['low', 'medium', 'high', 'critical'], default: 'medium' })
  priority: string;

  @Prop({ enum: ['pending', 'accepted', 'dismissed'], default: 'pending' })
  status: string;

  @Prop({ type: Types.ObjectId, ref: 'PurchaseRequest' })
  purchaseRequestId: Types.ObjectId;

  @Prop()
  resolvedAt: Date;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  resolvedBy: Types.ObjectId;
}

export type ReorderSuggestionDocument = ReorderSuggestion & Document;
export const ReorderSuggestionSchema = SchemaFactory.createForClass(ReorderSuggestion);
ReorderSuggestionSchema.index({ status: 1 });
ReorderSuggestionSchema.index({ priority: -1 });
ReorderSuggestionSchema.index({ productId: 1 });
