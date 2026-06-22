import { PartialType } from '@nestjs/swagger';
import { CreateSupplierDto } from './create-supplier.dto';
import { IsEnum, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateSupplierDto extends PartialType(CreateSupplierDto) {
  @ApiPropertyOptional({ enum: ['active', 'inactive', 'blacklisted'] })
  @IsOptional()
  @IsEnum(['active', 'inactive', 'blacklisted'])
  status?: string;
}
