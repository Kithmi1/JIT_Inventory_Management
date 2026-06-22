import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  Min,
  IsArray,
  IsMongoId,
  IsBoolean,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProductDto {
  @ApiProperty({ example: 'Laptop Dell Inspiron' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'SKU-LAP-001' })
  @IsString()
  @IsNotEmpty()
  sku: string;

  @ApiPropertyOptional({ example: 'Dell Inspiron 15 3000 Series' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'IT' })
  @IsString()
  @IsNotEmpty()
  category: string;

  @ApiPropertyOptional({ example: 'pieces', default: 'pieces' })
  @IsOptional()
  @IsString()
  unit?: string;

  @ApiProperty({ example: 85000 })
  @IsNumber()
  @Min(0)
  unitPrice: number;

  @ApiPropertyOptional({ example: 10, default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  currentQuantity?: number;

  @ApiProperty({ example: 5 })
  @IsNumber()
  @Min(0)
  reorderLevel: number;

  @ApiPropertyOptional({ example: 20, default: 50 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  reorderQuantity?: number;

  @ApiPropertyOptional({ example: 100 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  maxStockLevel?: number;

  @ApiPropertyOptional({ example: false, description: 'True for items sold by weight (kg, g, etc.)' })
  @IsOptional()
  @IsBoolean()
  soldByWeight?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  supplierId?: string;

  @ApiPropertyOptional({ example: 'Warehouse A - Shelf 3' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  barcode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiPropertyOptional({ type: [String], example: ['electronics', 'office'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}
