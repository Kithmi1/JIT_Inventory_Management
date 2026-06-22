import {
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  IsDateString,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class StockOutDto {
  @ApiProperty({ description: 'Product ID' })
  @IsMongoId()
  productId: string;

  @ApiProperty({ example: 5, description: 'Quantity to remove' })
  @IsNumber()
  @Min(0.001)
  quantity: number;

  @ApiProperty({
    example: 'customer-order',
    description: 'Reason for stock out',
  })
  @IsString()
  reason: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;

  @ApiProperty({ example: '2026-06-18' })
  @IsDateString()
  date: string;
}
