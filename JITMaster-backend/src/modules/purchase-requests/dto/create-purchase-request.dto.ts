import { IsEnum, IsMongoId, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePurchaseRequestDto {
  @ApiProperty() @IsMongoId()
  productId: string;

  @ApiProperty({ example: 50 }) @IsNumber() @Min(1)
  requestedQuantity: number;

  @ApiProperty({ example: 'Stock is running low' }) @IsString() @IsNotEmpty()
  reason: string;

  @ApiPropertyOptional({ enum: ['low', 'medium', 'high', 'urgent'] })
  @IsOptional() @IsEnum(['low', 'medium', 'high', 'urgent'])
  priority?: string;

  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0)
  estimatedCost?: number;

  @ApiPropertyOptional() @IsOptional() @IsMongoId()
  supplierId?: string;
}
