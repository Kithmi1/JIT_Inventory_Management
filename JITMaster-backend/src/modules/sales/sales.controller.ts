import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { SalesService } from './sales.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '../../common/enums';

@ApiTags('POS Sales')
@ApiBearerAuth()
@Controller('sales')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post()
  @Roles(Role.CASHIER, Role.ADMIN)
  @ApiOperation({ summary: 'Create a POS sale' })
  create(@Body() dto: CreateSaleDto, @CurrentUser() user: any) {
    return this.salesService.createSale(dto, user.userId);
  }

  @Get()
  @Roles(Role.CASHIER, Role.ADMIN)
  @ApiOperation({ summary: 'List sales' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'cashierId', required: false })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('cashierId') cashierId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.salesService.findAll({ page: page || 1, limit: limit || 10, search, status, cashierId, startDate, endDate });
  }

  @Get('stats')
  @Roles(Role.CASHIER, Role.ADMIN)
  @ApiOperation({ summary: 'Get POS sales statistics' })
  getStats() { return this.salesService.getStats(); }

  @Get(':id')
  @Roles(Role.CASHIER, Role.ADMIN)
  @ApiOperation({ summary: 'Get sale by ID' })
  findOne(@Param('id') id: string) { return this.salesService.findById(id); }

  @Patch(':id/void')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Void a sale (Admin only)' })
  voidSale(@Param('id') id: string, @Body() body: { reason: string }, @CurrentUser() user: any) {
    return this.salesService.voidSale(id, body.reason, user.userId);
  }
}
