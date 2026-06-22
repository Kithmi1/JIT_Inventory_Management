import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class Product {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, unique: true, uppercase: true, trim: true })
  sku: string;

  @Prop()
  description: string;

  @Prop({ required: true })
  category: string;

  @Prop({ default: 'pieces' })
  unit: string;

  @Prop({ required: true, min: 0 })
  unitPrice: number;

  @Prop({ default: 0, min: 0 })
  currentQuantity: number;

  @Prop({ required: true, min: 0 })
  reorderLevel: number;

  @Prop({ default: 50, min: 1 })
  reorderQuantity: number;

  @Prop({ min: 0 })
  maxStockLevel: number;

  @Prop({ type: Types.ObjectId, ref: 'Supplier' })
  supplierId: Types.ObjectId;

  @Prop()
  location: string;

  @Prop()
  barcode: string;

  @Prop()
  imageUrl: string;

  @Prop({ default: false })
  soldByWeight: boolean;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ type: [String], default: [] })
  tags: string[];

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;
}

export type ProductDocument = Product & Document;
export const ProductSchema = SchemaFactory.createForClass(Product);

ProductSchema.index({ name: 'text', description: 'text' });
ProductSchema.index({ category: 1 });
ProductSchema.index({ currentQuantity: 1, reorderLevel: 1 });
ProductSchema.index({ supplierId: 1 });
