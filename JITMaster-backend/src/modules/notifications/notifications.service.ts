import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { OnEvent } from '@nestjs/event-emitter';
import { Notification, NotificationDocument } from './schemas/notification.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { Supplier, SupplierDocument } from '../suppliers/schemas/supplier.schema';
import { NotificationType, Role } from '../../common/enums';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { NotificationsGateway } from './notifications.gateway';
import { EmailService } from '../email/email.service';
import { EmailTemplates } from '../email/email-templates';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectModel(Notification.name) private notifModel: Model<NotificationDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Supplier.name) private supplierModel: Model<SupplierDocument>,
    private gateway: NotificationsGateway,
    private emailService: EmailService,
  ) {}

  async createAndSend(data: {
    type: NotificationType; title: string; message: string;
    recipientId: string; relatedEntityType?: string; relatedEntityId?: string; priority?: string;
  }) {
    const notif = await this.notifModel.create({
      ...data,
      recipientId: new Types.ObjectId(data.recipientId),
      relatedEntityId: data.relatedEntityId ? new Types.ObjectId(data.relatedEntityId) : undefined,
    });
    this.gateway.sendToUser(data.recipientId, notif);
    return notif;
  }

  async notifyRole(role: Role, type: NotificationType, title: string, message: string, relatedEntityType?: string, relatedEntityId?: string) {
    const users = await this.userModel.find({ role, isActive: true });
    for (const user of users) {
      await this.createAndSend({
        type, title, message,
        recipientId: user._id.toString(),
        relatedEntityType,
        relatedEntityId,
        priority: 'medium',
      });
    }
  }

  async getForUser(userId: string, paginationDto: PaginationDto) {
    const { page = 1, limit = 20 } = paginationDto;
    const skip = (page - 1) * limit;
    const filter = { recipientId: new Types.ObjectId(userId) };
    const [notifications, total] = await Promise.all([
      this.notifModel.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
      this.notifModel.countDocuments(filter),
    ]);
    return { notifications, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getUnreadCount(userId: string) {
    return this.notifModel.countDocuments({ recipientId: new Types.ObjectId(userId), isRead: false });
  }

  async markAsRead(id: string) {
    return this.notifModel.findByIdAndUpdate(id, { isRead: true, readAt: new Date() }, { returnDocument: 'after' });
  }

  async markAllAsRead(userId: string) {
    await this.notifModel.updateMany(
      { recipientId: new Types.ObjectId(userId), isRead: false },
      { isRead: true, readAt: new Date() },
    );
    return { message: 'All marked as read' };
  }

  @OnEvent('stock.low-stock')
  async handleLowStock(payload: any) {
    const product = payload.product;

    await this.notifyRole(Role.ADMIN, NotificationType.LOW_STOCK,
      'Low Stock Alert', `${product.name} is running low (${product.currentQuantity} remaining)`,
      'product', product._id?.toString());

    await this.notifyRole(Role.STOCK_MAINTAINER, NotificationType.LOW_STOCK,
      'Low Stock Alert', `${product.name} is running low (${product.currentQuantity} remaining)`,
      'product', product._id?.toString());

    const admins = await this.userModel.find({ role: Role.ADMIN, isActive: true });
    for (const admin of admins) {
      const email = EmailTemplates.lowStockAlert({
        productName: product.name,
        sku: product.sku,
        currentQuantity: product.currentQuantity,
        reorderLevel: product.reorderLevel,
        category: product.category,
        recipientName: `${admin.firstName} ${admin.lastName}`,
      });
      await this.emailService.sendEmail(admin.email, email.subject, email.html);
    }

    if (product.supplierId) {
      const supplier = await this.supplierModel.findById(product.supplierId);
      if (supplier && supplier.status === 'active') {
        const email = EmailTemplates.lowStockAlert({
          productName: product.name,
          sku: product.sku,
          currentQuantity: product.currentQuantity,
          reorderLevel: product.reorderLevel,
          category: product.category,
          recipientName: supplier.contactPerson,
        });
        await this.emailService.sendEmail(supplier.email, email.subject, email.html);
        this.logger.log(`Low stock email sent to supplier: ${supplier.companyName} (${supplier.email})`);
      }
    }
  }

  @OnEvent('stock.out-of-stock')
  async handleOutOfStock(payload: any) {
    const product = payload.product;

    await this.notifyRole(Role.ADMIN, NotificationType.OUT_OF_STOCK,
      'Out of Stock!', `${product.name} is now out of stock`,
      'product', product._id?.toString());

    await this.notifyRole(Role.STOCK_MAINTAINER, NotificationType.OUT_OF_STOCK,
      'Out of Stock!', `${product.name} is now out of stock`,
      'product', product._id?.toString());

    const admins = await this.userModel.find({ role: Role.ADMIN, isActive: true });
    for (const admin of admins) {
      const email = EmailTemplates.lowStockAlert({
        productName: product.name,
        sku: product.sku,
        currentQuantity: 0,
        reorderLevel: product.reorderLevel,
        category: product.category,
        recipientName: `${admin.firstName} ${admin.lastName}`,
      });
      await this.emailService.sendEmail(admin.email, email.subject, email.html);
    }

    if (product.supplierId) {
      const supplier = await this.supplierModel.findById(product.supplierId);
      if (supplier && supplier.status === 'active') {
        const email = EmailTemplates.lowStockAlert({
          productName: product.name,
          sku: product.sku,
          currentQuantity: 0,
          reorderLevel: product.reorderLevel,
          category: product.category,
          recipientName: supplier.contactPerson,
        });
        await this.emailService.sendEmail(supplier.email, email.subject, email.html);
      }
    }
  }

  @OnEvent('purchase-request.created')
  async handlePRCreated(pr: any) {
    await this.notifyRole(Role.ADMIN, NotificationType.PURCHASE_REQUEST_CREATED,
      'New Purchase Request', `Purchase request ${pr.requestNumber} has been created`,
      'purchase-request', pr._id?.toString());
  }

  @OnEvent('purchase-request.approved')
  async handlePRApproved(pr: any) {
    await this.createAndSend({
      type: NotificationType.PURCHASE_REQUEST_APPROVED,
      title: 'Request Approved',
      message: `Your purchase request ${pr.requestNumber} has been approved`,
      recipientId: pr.requestedBy?.toString(),
      relatedEntityType: 'purchase-request',
      relatedEntityId: pr._id?.toString(),
    });

    const requester = await this.userModel.findById(pr.requestedBy);
    if (requester) {
      const populatedPR = await pr.populate?.('productId', 'name') || pr;
      const productName = populatedPR.productId?.name || 'Unknown Product';
      const email = EmailTemplates.purchaseRequestApproved({
        requestNumber: pr.requestNumber,
        productName,
        quantity: pr.requestedQuantity,
        recipientName: `${requester.firstName} ${requester.lastName}`,
        reviewNotes: pr.reviewNotes,
      });
      await this.emailService.sendEmail(requester.email, email.subject, email.html);
    }
  }

  @OnEvent('purchase-request.rejected')
  async handlePRRejected(pr: any) {
    await this.createAndSend({
      type: NotificationType.PURCHASE_REQUEST_REJECTED,
      title: 'Request Rejected',
      message: `Your purchase request ${pr.requestNumber} has been rejected: ${pr.reviewNotes}`,
      recipientId: pr.requestedBy?.toString(),
      relatedEntityType: 'purchase-request',
      relatedEntityId: pr._id?.toString(),
    });

    const requester = await this.userModel.findById(pr.requestedBy);
    if (requester) {
      const populatedPR = await pr.populate?.('productId', 'name') || pr;
      const productName = populatedPR.productId?.name || 'Unknown Product';
      const email = EmailTemplates.purchaseRequestRejected({
        requestNumber: pr.requestNumber,
        productName,
        quantity: pr.requestedQuantity,
        recipientName: `${requester.firstName} ${requester.lastName}`,
        reviewNotes: pr.reviewNotes,
      });
      await this.emailService.sendEmail(requester.email, email.subject, email.html);
    }
  }

  @OnEvent('reorder.suggestion-created')
  async handleReorderSuggestion(payload: any) {
    await this.notifyRole(Role.ADMIN, NotificationType.REORDER_SUGGESTION,
      'Reorder Suggestion', `${payload.product.name} needs restocking (current: ${payload.product.currentQuantity})`,
      'product', payload.product._id?.toString());
  }
}
