import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Product, ProductDocument } from './schemas/product.schema';
import { Category, CategoryDocument } from './schemas/category.schema';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
    @InjectModel(Category.name) private categoryModel: Model<CategoryDocument>,
  ) {}

  async create(
    createProductDto: CreateProductDto,
    userId: string,
  ): Promise<ProductDocument> {
    const existing = await this.productModel.findOne({
      sku: createProductDto.sku.toUpperCase(),
    });
    if (existing) {
      throw new ConflictException('Product with this SKU already exists');
    }

    const product = new this.productModel({
      ...createProductDto,
      createdBy: new Types.ObjectId(userId),
    });
    return product.save();
  }

  async findAll(
    paginationDto: PaginationDto & { category?: string; status?: string },
  ) {
    const { page = 1, limit = 10, search, category, status } = paginationDto;
    const skip = (page - 1) * limit;

    const filter: any = { isActive: true };

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    if (category) {
      filter.category = category;
    }

    if (status === 'low-stock') {
      filter.$expr = {
        $and: [
          { $gt: ['$currentQuantity', 0] },
          { $lte: ['$currentQuantity', '$reorderLevel'] },
        ],
      };
    } else if (status === 'out-of-stock') {
      filter.currentQuantity = 0;
    } else if (status === 'in-stock') {
      filter.$expr = { $gt: ['$currentQuantity', '$reorderLevel'] };
    }

    const [products, total] = await Promise.all([
      this.productModel
        .find(filter)
        .populate('supplierId', 'companyName contactPerson')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      this.productModel.countDocuments(filter),
    ]);

    return {
      products,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: string): Promise<ProductDocument> {
    const product = await this.productModel
      .findById(id)
      .populate('supplierId', 'companyName contactPerson email phone');
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async update(
    id: string,
    updateProductDto: UpdateProductDto,
  ): Promise<ProductDocument> {
    const product = await this.productModel.findByIdAndUpdate(
      id,
      updateProductDto,
      { returnDocument: 'after' },
    );
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async remove(id: string): Promise<ProductDocument> {
    const product = await this.productModel.findByIdAndUpdate(
      id,
      { isActive: false },
      { returnDocument: 'after' },
    );
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async getLowStock() {
    return this.productModel
      .find({
        isActive: true,
        $expr: {
          $and: [
            { $gt: ['$currentQuantity', 0] },
            { $lte: ['$currentQuantity', '$reorderLevel'] },
          ],
        },
      })
      .sort({ currentQuantity: 1 });
  }

  async getOutOfStock() {
    return this.productModel
      .find({ isActive: true, currentQuantity: 0 })
      .sort({ updatedAt: -1 });
  }

  async getCategories() {
    return this.categoryModel.find({ isActive: true }).sort({ name: 1 });
  }

  async createCategory(name: string, description?: string) {
    const existing = await this.categoryModel.findOne({ name });
    if (existing) throw new ConflictException('Category already exists');
    const category = new this.categoryModel({ name, description });
    return category.save();
  }

  async getInventorySummary() {
    const [stats] = await this.productModel.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalQuantity: { $sum: '$currentQuantity' },
          totalValue: {
            $sum: { $multiply: ['$currentQuantity', '$unitPrice'] },
          },
          lowStockCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gt: ['$currentQuantity', 0] },
                    { $lte: ['$currentQuantity', '$reorderLevel'] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          outOfStockCount: {
            $sum: { $cond: [{ $eq: ['$currentQuantity', 0] }, 1, 0] },
          },
        },
      },
    ]);

    return stats || {
      totalProducts: 0,
      totalQuantity: 0,
      totalValue: 0,
      lowStockCount: 0,
      outOfStockCount: 0,
    };
  }
}
