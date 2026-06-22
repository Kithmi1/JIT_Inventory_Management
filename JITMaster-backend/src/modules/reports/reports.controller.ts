import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums';

@ApiTags('Reports')
@ApiBearerAuth()
@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('inventory')
  @Roles(Role.ADMIN, Role.PURCHASING_OFFICER)
  @ApiOperation({ summary: 'Full inventory report' })
  getInventory() { return this.reportsService.getInventoryReport(); }

  @Get('fast-slow-moving')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Fast and slow moving products' })
  @ApiQuery({ name: 'days', required: false })
  getFastSlow(@Query('days') days?: number) { return this.reportsService.getFastSlowMoving(days || 30); }

  @Get('stock-valuation')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Stock valuation by category' })
  getValuation() { return this.reportsService.getStockValuation(); }

  @Get('supplier-performance')
  @Roles(Role.ADMIN, Role.PURCHASING_OFFICER)
  @ApiOperation({ summary: 'Supplier performance report' })
  getSupplierPerf() { return this.reportsService.getSupplierPerformance(); }
}
