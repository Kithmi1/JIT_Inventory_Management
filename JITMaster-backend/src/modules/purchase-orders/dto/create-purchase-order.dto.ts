import { IsArray, IsDateString, IsMongoId, IsNumber, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

class OrderItemDto {
  @ApiProperty() @IsMongoId() productId: string;
  @ApiProperty({ example: 20 }) @IsNumber() @Min(1) quantity: number;
  @ApiProperty({ example: 5000 }) @IsNumber() @Min(0) unitPrice: number;
}

export class CreatePurchaseOrderDto {
  @ApiProperty() @IsMongoId()
  supplierId: string;

  @ApiProperty({ type: [OrderItemDto] })
  @IsArray() @ValidateNested({ each: true }) @Type(() => OrderItemDto)
  items: OrderItemDto[];

  @ApiPropertyOptional() @IsOptional() @IsMongoId()
  purchaseRequestId?: string;

  @ApiPropertyOptional() @IsOptional() @IsDateString()
  expectedDeliveryDate?: string;

  @ApiPropertyOptional() @IsOptional() @IsString()
  notes?: string;
}
