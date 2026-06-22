import { IsBoolean, IsMongoId, IsNumber, IsOptional, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateReorderRuleDto {
  @ApiProperty() @IsMongoId()
  productId: string;

  @ApiProperty({ example: 5 }) @IsNumber() @Min(0)
  minStockLevel: number;

  @ApiProperty({ example: 10 }) @IsNumber() @Min(0)
  reorderPoint: number;

  @ApiProperty({ example: 50 }) @IsNumber() @Min(1)
  reorderQuantity: number;

  @ApiPropertyOptional({ example: 200 }) @IsOptional() @IsNumber() @Min(0)
  maxStockLevel?: number;

  @ApiPropertyOptional({ example: 7 }) @IsOptional() @IsNumber() @Min(1)
  leadTimeDays?: number;

  @ApiPropertyOptional() @IsOptional() @IsBoolean()
  autoCreatePurchaseRequest?: boolean;

  @ApiPropertyOptional() @IsOptional() @IsMongoId()
  preferredSupplierId?: string;
}
