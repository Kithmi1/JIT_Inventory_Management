import { IsArray, IsMongoId, IsNumber, IsString, Min, ValidateNested } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

class ReturnItemDto {
  @ApiProperty() @IsMongoId() productId: string;
  @ApiProperty({ example: 1 }) @IsNumber() @Min(1) quantity: number;
}

export class CreateReturnDto {
  @ApiProperty() @IsMongoId() saleId: string;

  @ApiProperty({ type: [ReturnItemDto] })
  @IsArray() @ValidateNested({ each: true }) @Type(() => ReturnItemDto)
  items: ReturnItemDto[];

  @ApiProperty({ example: 'cash' }) @IsString() refundMethod: string;
  @ApiProperty({ example: 'Damaged item' }) @IsString() reason: string;
}
