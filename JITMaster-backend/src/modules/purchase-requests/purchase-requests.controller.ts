import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { PurchaseRequestsService } from './purchase-requests.service';
import { CreatePurchaseRequestDto } from './dto/create-purchase-request.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '../../common/enums';

@ApiTags('Purchase Requests')
@ApiBearerAuth()
@Controller('purchase-requests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PurchaseRequestsController {
  constructor(private readonly prService: PurchaseRequestsService) {}

  @Post()
  @Roles(Role.ADMIN, Role.STOCK_MAINTAINER, Role.PURCHASING_OFFICER)
  @ApiOperation({ summary: 'Create purchase request' })
  create(@Body() dto: CreatePurchaseRequestDto, @CurrentUser() user: any) {
    return this.prService.create(dto, user.userId);
  }

  @Get()
  @ApiOperation({ summary: 'List purchase requests' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'requestedBy', required: false })
  findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('requestedBy') requestedBy?: string,
  ) {
    return this.prService.findAll({ page: page || 1, limit: limit || 10, search, status, requestedBy });
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get purchase request statistics' })
  getStats() { return this.prService.getStats(); }

  @Get(':id')
  @ApiOperation({ summary: 'Get purchase request by ID' })
  findOne(@Param('id') id: string) { return this.prService.findById(id); }

  @Patch(':id/approve')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Approve purchase request (Admin)' })
  approve(@Param('id') id: string, @CurrentUser() user: any, @Body() body: { reviewNotes?: string }) {
    return this.prService.approve(id, user.userId, body.reviewNotes);
  }

  @Patch(':id/reject')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Reject purchase request (Admin)' })
  reject(@Param('id') id: string, @CurrentUser() user: any, @Body() body: { reviewNotes: string }) {
    return this.prService.reject(id, user.userId, body.reviewNotes);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Cancel purchase request' })
  cancel(@Param('id') id: string, @CurrentUser() user: any) {
    return this.prService.cancel(id, user.userId);
  }
}
