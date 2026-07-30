import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { Role } from '../../../common/enums';

@Schema({ _id: false })
export class NotificationPreferences {
  @Prop({ default: true })
  lowStockAlerts: boolean;

  @Prop({ default: true })
  stockOutAlerts: boolean;

  @Prop({ default: true })
  approvalNotifications: boolean;

  @Prop({ default: true })
  emailNotifications: boolean;

  @Prop({ default: false })
  smsNotifications: boolean;
}

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true })
  firstName: string;

  @Prop({ required: true })
  lastName: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true, select: false })
  password: string;

  @Prop()
  phone: string;

  @Prop({ required: true, enum: Role })
  role: Role;

  @Prop()
  department: string;

  @Prop()
  profileImage: string;

  @Prop({ type: Types.ObjectId, ref: 'Supplier' })
  supplierId: Types.ObjectId;

  @Prop({ default: true })
  isActive: boolean;

  @Prop()
  deactivationReason: string;

  @Prop()
  lastLogin: Date;

  @Prop({ type: NotificationPreferences, default: () => ({}) })
  notificationPreferences: NotificationPreferences;
}

export type UserDocument = User & Document;
export const UserSchema = SchemaFactory.createForClass(User);

UserSchema.index({ role: 1 });

UserSchema.set('toJSON', {
  transform: (_doc: any, ret: any) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});
