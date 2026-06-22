import { Injectable, NotFoundException, ConflictException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Cron, CronExpression } from '@nestjs/schedule';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ReorderRule, ReorderRuleDocument } from './schemas/reorder-rule.schema';
import { ReorderSuggestion, ReorderSuggestionDocument } from './schemas/reorder-suggestion.schema';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { CreateReorderRuleDto } from './dto/create-reorder-rule.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';

@Injectable()
export class ReorderService {
  private readonly logger = new Logger(ReorderService.name);

  constructor(
    @InjectModel(ReorderRule.name) private ruleModel: Model<ReorderRuleDocument>,
    @InjectModel(ReorderSuggestion.name) private suggestionModel: Model<ReorderSuggestionDocument>,
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
    private eventEmitter: EventEmitter2,
  ) {}

  async createRule(dto: CreateReorderRuleDto) {
    const existing = await this.ruleModel.findOne({ productId: new Types.ObjectId(dto.productId) });
    if (existing) throw new ConflictException('Rule already exists for this product. Update it instead.');
    return this.ruleModel.create({
      ...dto,
      productId: new Types.ObjectId(dto.productId),
      preferredSupplierId: dto.preferredSupplierId ? new Types.ObjectId(dto.preferredSupplierId) : undefined,
    });
  }

  async updateRule(productId: string, dto: Partial<CreateReorderRuleDto>) {
    const rule = await this.ruleModel.findOneAndUpdate(
      { productId: new Types.ObjectId(productId) },
      { ...dto, preferredSupplierId: dto.preferredSupplierId ? new Types.ObjectId(dto.preferredSupplierId) : undefined },
      { returnDocument: 'after', upsert: true },
    );
    return rule;
  }

  async getRules(paginationDto: PaginationDto) {
    const { page = 1, limit = 10 } = paginationDto;
    const skip = (page - 1) * limit;
    const [rules, total] = await Promise.all([
      this.ruleModel.find().populate('productId', 'name sku currentQuantity category').populate('preferredSupplierId', 'companyName')
        .skip(skip).limit(limit).sort({ createdAt: -1 }),
      this.ruleModel.countDocuments(),
    ]);
    return { rules, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async deleteRule(productId: string) {
    const rule = await this.ruleModel.findOneAndDelete({ productId: new Types.ObjectId(productId) });
    if (!rule) throw new NotFoundException('Rule not found');
    return rule;
  }

  async getSuggestions(paginationDto: PaginationDto & { status?: string }) {
    const { page = 1, limit = 10, status } = paginationDto;
    const skip = (page - 1) * limit;
    const filter: any = {};
    if (status) filter.status = status;

    const [suggestions, total] = await Promise.all([
      this.suggestionModel.find(filter)
        .populate('productId', 'name sku currentQuantity category unitPrice')
        .populate('suggestedSupplierId', 'companyName')
        .skip(skip).limit(limit).sort({ priority: -1, createdAt: -1 }),
      this.suggestionModel.countDocuments(filter),
    ]);
    return { suggestions, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async acceptSuggestion(id: string, userId: string) {
    const suggestion = await this.suggestionModel.findById(id);
    if (!suggestion) throw new NotFoundException('Suggestion not found');
    suggestion.status = 'accepted';
    suggestion.resolvedAt = new Date();
    suggestion.resolvedBy = new Types.ObjectId(userId);
    await suggestion.save();
    this.eventEmitter.emit('reorder.suggestion-accepted', suggestion);
    return suggestion;
  }

  async dismissSuggestion(id: string, userId: string) {
    const suggestion = await this.suggestionModel.findById(id);
    if (!suggestion) throw new NotFoundException('Suggestion not found');
    suggestion.status = 'dismissed';
    suggestion.resolvedAt = new Date();
    suggestion.resolvedBy = new Types.ObjectId(userId);
    await suggestion.save();
    return suggestion;
  }

  @Cron(CronExpression.EVERY_30_MINUTES)
  async checkReorderLevels() {
    this.logger.log('Running JIT reorder check...');
    const rules = await this.ruleModel.find({ isActive: true }).populate('productId');
    let suggestionsCreated = 0;

    for (const rule of rules) {
      const product = rule.productId as any;
      if (!product || !product.isActive) continue;

      if (product.currentQuantity <= rule.reorderPoint) {
        const existingPending = await this.suggestionModel.findOne({
          productId: product._id,
          status: 'pending',
        });
        if (existingPending) continue;

        const priority = product.currentQuantity === 0 ? 'critical'
          : product.currentQuantity <= rule.minStockLevel ? 'high'
          : product.currentQuantity <= rule.reorderPoint ? 'medium' : 'low';

        await this.suggestionModel.create({
          productId: product._id,
          currentQuantity: product.currentQuantity,
          reorderPoint: rule.reorderPoint,
          suggestedQuantity: rule.reorderQuantity,
          suggestedSupplierId: rule.preferredSupplierId,
          estimatedCost: rule.reorderQuantity * (product.unitPrice || 0),
          priority,
        });

        suggestionsCreated++;
        this.eventEmitter.emit('reorder.suggestion-created', { product, rule });
      }

      rule.lastCheckedAt = new Date();
      await rule.save();
    }

    this.logger.log(`JIT check complete. ${suggestionsCreated} new suggestions created.`);
    return { checked: rules.length, suggestionsCreated };
  }
}
