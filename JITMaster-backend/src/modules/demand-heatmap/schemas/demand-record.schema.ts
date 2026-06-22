import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class DemandRecord {
  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  productId: Types.ObjectId;

  @Prop({ required: true })
  quantity: number;

  @Prop({ required: true })
  date: Date;

  @Prop()
  dayOfWeek: number;

  @Prop()
  weekOfYear: number;

  @Prop()
  month: number;

  @Prop()
  year: number;

  @Prop()
  hour: number;

  @Prop()
  category: string;
}

export type DemandRecordDocument = DemandRecord & Document;
export const DemandRecordSchema = SchemaFactory.createForClass(DemandRecord);
DemandRecordSchema.index({ productId: 1, date: -1 });
DemandRecordSchema.index({ category: 1, date: -1 });
DemandRecordSchema.index({ year: 1, month: 1 });
