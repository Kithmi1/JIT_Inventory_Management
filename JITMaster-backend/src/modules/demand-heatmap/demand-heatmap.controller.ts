import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { DemandHeatmapService } from './demand-heatmap.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums';

@ApiTags('Demand Heatmap')
@ApiBearerAuth()
@Controller('demand-heatmap')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class DemandHeatmapController {
  constructor(private readonly service: DemandHeatmapService) {}

  @Get('by-day')
  @ApiOperation({ summary: 'Demand by day of week' })
  getByDay(@Query('year') year?: number) { return this.service.getByDayOfWeek(year); }

  @Get('by-hour')
  @ApiOperation({ summary: 'Demand by hour of day' })
  getByHour(@Query('year') year?: number) { return this.service.getByHour(year); }

  @Get('by-product')
  @ApiOperation({ summary: 'Top products by demand' })
  @ApiQuery({ name: 'limit', required: false })
  getByProduct(@Query('limit') limit?: number) { return this.service.getByProduct(limit || 10); }

  @Get('by-category')
  @ApiOperation({ summary: 'Demand by category' })
  getByCategory() { return this.service.getByCategory(); }

  @Get('trends')
  @ApiOperation({ summary: 'Monthly demand trends' })
  getTrends(@Query('months') months?: number) { return this.service.getMonthlyTrends(months || 12); }

  @Get('grid')
  @ApiOperation({ summary: 'Heatmap grid (day x hour)' })
  getGrid() { return this.service.getHeatmapGrid(); }
}
