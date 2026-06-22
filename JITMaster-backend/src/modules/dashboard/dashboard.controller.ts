import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '../../common/enums';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('admin')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Admin dashboard stats' })
  getAdminStats() { return this.dashboardService.getAdminStats(); }

  @Get('stock-maintainer')
  @Roles(Role.ADMIN, Role.STOCK_MAINTAINER)
  @ApiOperation({ summary: 'Stock maintainer dashboard stats' })
  getStockMaintainerStats() { return this.dashboardService.getStockMaintainerStats(); }
}
