import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { PurchaseRequestStatus } from '../../../common/enums';

@Schema({ timestamps: true })
export class PurchaseRequest {
  @Prop({ required: true, unique: true })
  requestNumber: string;

  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  productId: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  requestedQuantity: number;

  @Prop({ required: true })
  reason: string;

  @Prop({ enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' })
  priority: string;

  @Prop({ enum: PurchaseRequestStatus, default: PurchaseRequestStatus.PENDING })
  status: PurchaseRequestStatus;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  requestedBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  reviewedBy: Types.ObjectId;

  @Prop()
  reviewedAt: Date;

  @Prop()
  reviewNotes: string;

  @Prop({ min: 0 })
  estimatedCost: number;

  @Prop({ type: Types.ObjectId, ref: 'Supplier' })
  supplierId: Types.ObjectId;
}

export type PurchaseRequestDocument = PurchaseRequest & Document;
export const PurchaseRequestSchema = SchemaFactory.createForClass(PurchaseRequest);

PurchaseRequestSchema.index({ status: 1 });
PurchaseRequestSchema.index({ requestedBy: 1 });
PurchaseRequestSchema.index({ productId: 1 });
