import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { SalesReturnsService } from './sales-returns.service';
import { CreateReturnDto } from './dto/create-return.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '../../common/enums';

@ApiTags('POS Returns')
@ApiBearerAuth()
@Controller('sales-returns')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SalesReturnsController {
  constructor(private readonly returnsService: SalesReturnsService) {}

  @Post()
  @Roles(Role.CASHIER, Role.ADMIN)
  @ApiOperation({ summary: 'Process a sale return' })
  create(@Body() dto: CreateReturnDto, @CurrentUser() user: any) {
    return this.returnsService.createReturn(dto, user.userId);
  }

  @Get()
  @Roles(Role.CASHIER, Role.ADMIN)
  @ApiOperation({ summary: 'List returns' })
  findAll(@Query() pagination: PaginationDto) { return this.returnsService.findAll(pagination); }

  @Get(':id')
  @Roles(Role.CASHIER, Role.ADMIN)
  @ApiOperation({ summary: 'Get return by ID' })
  findOne(@Param('id') id: string) { return this.returnsService.findById(id); }
}
