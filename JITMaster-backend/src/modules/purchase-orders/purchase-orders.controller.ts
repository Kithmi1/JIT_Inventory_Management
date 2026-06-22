import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { PurchaseOrdersService } from './purchase-orders.service';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role, PurchaseOrderStatus } from '../../common/enums';

@ApiTags('Purchase Orders')
@ApiBearerAuth()
@Controller('purchase-orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PurchaseOrdersController {
  constructor(private readonly poService: PurchaseOrdersService) {}

  @Post()
  @Roles(Role.ADMIN, Role.PURCHASING_OFFICER)
  @ApiOperation({ summary: 'Create purchase order' })
  create(@Body() dto: CreatePurchaseOrderDto, @CurrentUser() user: any) {
    return this.poService.create(dto, user.userId);
  }

  @Get()
  @ApiOperation({ summary: 'List purchase orders' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'supplierId', required: false })
  findAll(@Query('page') page?: number, @Query('limit') limit?: number, @Query('search') search?: string, @Query('status') status?: string, @Query('supplierId') supplierId?: string) {
    return this.poService.findAll({ page: page || 1, limit: limit || 10, search, status, supplierId });
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get purchase order statistics' })
  getStats() { return this.poService.getStats(); }

  @Get(':id')
  @ApiOperation({ summary: 'Get purchase order by ID' })
  findOne(@Param('id') id: string) { return this.poService.findById(id); }

  @Patch(':id/status')
  @Roles(Role.ADMIN, Role.PURCHASING_OFFICER)
  @ApiOperation({ summary: 'Update order status' })
  updateStatus(@Param('id') id: string, @Body() body: { status: PurchaseOrderStatus }, @CurrentUser() user: any) {
    return this.poService.updateStatus(id, body.status, user.userId);
  }

  @Post(':id/receive')
  @Roles(Role.ADMIN, Role.STOCK_MAINTAINER)
  @ApiOperation({ summary: 'Receive order - auto creates stock-in transactions' })
  receive(@Param('id') id: string, @CurrentUser() user: any) {
    return this.poService.receiveOrder(id, user.userId);
  }
}
