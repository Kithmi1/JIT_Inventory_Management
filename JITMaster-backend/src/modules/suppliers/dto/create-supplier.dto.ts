import { IsEmail, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min, ValidateNested } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

class AddressDto {
  @IsOptional() @IsString() street?: string;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsString() state?: string;
  @IsOptional() @IsString() postalCode?: string;
  @IsOptional() @IsString() country?: string;
}

export class CreateSupplierDto {
  @ApiProperty({ example: 'ABC Suppliers Ltd' })
  @IsString() @IsNotEmpty()
  companyName: string;

  @ApiProperty({ example: 'John Silva' })
  @IsString() @IsNotEmpty()
  contactPerson: string;

  @ApiProperty({ example: 'abc@suppliers.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: '0771234567' })
  @IsString() @IsNotEmpty()
  phone: string;

  @ApiPropertyOptional()
  @IsOptional() @ValidateNested() @Type(() => AddressDto)
  address?: AddressDto;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  website?: string;

  @ApiPropertyOptional({ example: 3 })
  @IsOptional() @IsNumber() @Min(1) @Max(5)
  rating?: number;

  @ApiPropertyOptional({ example: 'Net 30' })
  @IsOptional() @IsString()
  paymentTerms?: string;

  @ApiPropertyOptional({ example: 7 })
  @IsOptional() @IsNumber() @Min(1)
  leadTimeDays?: number;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  notes?: string;
}
