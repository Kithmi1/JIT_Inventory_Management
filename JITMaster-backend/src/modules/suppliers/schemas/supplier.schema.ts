import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ _id: false })
export class Address {
  @Prop() street: string;
  @Prop() city: string;
  @Prop() state: string;
  @Prop() postalCode: string;
  @Prop({ default: 'Sri Lanka' }) country: string;
}

@Schema({ timestamps: true })
export class Supplier {
  @Prop({ required: true, trim: true })
  companyName: string;

  @Prop({ required: true })
  contactPerson: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true })
  phone: string;

  @Prop({ type: Address, default: () => ({}) })
  address: Address;

  @Prop()
  website: string;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Product' }], default: [] })
  productsSupplied: Types.ObjectId[];

  @Prop({ min: 1, max: 5 })
  rating: number;

  @Prop()
  paymentTerms: string;

  @Prop({ default: 7 })
  leadTimeDays: number;

  @Prop({ enum: ['active', 'inactive', 'blacklisted'], default: 'active' })
  status: string;

  @Prop()
  notes: string;
}

export type SupplierDocument = Supplier & Document;
export const SupplierSchema = SchemaFactory.createForClass(Supplier);

SupplierSchema.index({ companyName: 'text' });
SupplierSchema.index({ status: 1 });
