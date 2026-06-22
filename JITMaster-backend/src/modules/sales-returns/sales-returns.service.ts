import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SaleReturn, SaleReturnDocument } from './schemas/sale-return.schema';
import { Sale, SaleDocument } from '../sales/schemas/sale.schema';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { CreateReturnDto } from './dto/create-return.dto';
import { SaleStatus } from '../../common/enums';
import { PaginationDto } from '../../common/dto/pagination.dto';

@Injectable()
export class SalesReturnsService {
  constructor(
    @InjectModel(SaleReturn.name) private returnModel: Model<SaleReturnDocument>,
    @InjectModel(Sale.name) private saleModel: Model<SaleDocument>,
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
  ) {}

  private async generateReturnNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const count = await this.returnModel.countDocuments({ returnNumber: { $regex: `^RET-${year}` } });
    return `RET-${year}-${String(count + 1).padStart(4, '0')}`;
  }

  async createReturn(dto: CreateReturnDto, userId: string) {
    const sale = await this.saleModel.findById(dto.saleId);
    if (!sale) throw new NotFoundException('Original sale not found');
    if (sale.status === SaleStatus.VOIDED) throw new BadRequestException('Cannot return a voided sale');
    if (sale.status === SaleStatus.RETURNED) throw new BadRequestException('All items from this sale have already been returned');

    const previousReturns = await this.returnModel.find({ saleId: sale._id, status: 'completed' });

    const alreadyReturnedMap = new Map<string, number>();
    for (const prev of previousReturns) {
      for (const item of prev.items) {
        const key = item.productId.toString();
        alreadyReturnedMap.set(key, (alreadyReturnedMap.get(key) || 0) + item.quantity);
      }
    }

    const returnItems: any[] = [];
    let returnTotal = 0;

    for (const returnItem of dto.items) {
      const saleItem = sale.items.find((si) => si.productId.toString() === returnItem.productId);
      if (!saleItem) throw new BadRequestException(`Product ${returnItem.productId} was not in the original sale`);

      const alreadyReturned = alreadyReturnedMap.get(returnItem.productId) || 0;
      const remainingReturnable = saleItem.quantity - alreadyReturned;

      if (remainingReturnable <= 0) {
        throw new BadRequestException(`All ${saleItem.quantity} unit(s) of ${saleItem.productName} have already been returned`);
      }
      if (returnItem.quantity > remainingReturnable) {
        throw new BadRequestException(`Cannot return ${returnItem.quantity} of ${saleItem.productName}. Only ${remainingReturnable} returnable (sold: ${saleItem.quantity}, already returned: ${alreadyReturned})`);
      }

      const lineTotal = saleItem.unitPrice * returnItem.quantity;
      returnItems.push({
        productId: new Types.ObjectId(returnItem.productId),
        productName: saleItem.productName,
        quantity: returnItem.quantity,
        unitPrice: saleItem.unitPrice,
        lineTotal,
      });
      returnTotal += lineTotal;

      await this.productModel.findByIdAndUpdate(
        returnItem.productId,
        { $inc: { currentQuantity: returnItem.quantity } },
      );
    }

    const returnNumber = await this.generateReturnNumber();
    const saleReturn = await this.returnModel.create({
      returnNumber,
      saleId: sale._id,
      originalInvoiceNumber: sale.invoiceNumber,
      items: returnItems,
      returnTotal,
      refundMethod: dto.refundMethod,
      reason: dto.reason,
      processedBy: new Types.ObjectId(userId),
      status: 'completed',
    });

    const allReturned = sale.items.every((si) => {
      const prevReturned = alreadyReturnedMap.get(si.productId.toString()) || 0;
      const nowReturning = dto.items.find((r) => r.productId === si.productId.toString())?.quantity || 0;
      return (prevReturned + nowReturning) >= si.quantity;
    });
    sale.status = allReturned ? SaleStatus.RETURNED : SaleStatus.PARTIALLY_RETURNED;
    await sale.save();

    return saleReturn;
  }

  async findAll(paginationDto: PaginationDto) {
    const { page = 1, limit = 10, search } = paginationDto;
    const skip = (page - 1) * limit;
    const filter: any = {};
    if (search) filter.$or = [
      { returnNumber: { $regex: search, $options: 'i' } },
      { originalInvoiceNumber: { $regex: search, $options: 'i' } },
    ];
    const [returns, total] = await Promise.all([
      this.returnModel.find(filter).populate('processedBy', 'firstName lastName').skip(skip).limit(limit).sort({ createdAt: -1 }),
      this.returnModel.countDocuments(filter),
    ]);
    return { returns, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findById(id: string) {
    const ret = await this.returnModel.findById(id).populate('processedBy', 'firstName lastName').populate('saleId');
    if (!ret) throw new NotFoundException('Return not found');
    return ret;
  }
}
