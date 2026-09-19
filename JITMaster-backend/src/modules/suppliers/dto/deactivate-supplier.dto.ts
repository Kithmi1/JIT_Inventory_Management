import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class DeactivateSupplierDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  reason: string;
}
