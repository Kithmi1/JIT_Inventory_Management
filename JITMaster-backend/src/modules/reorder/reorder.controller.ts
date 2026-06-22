import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { ReorderService } from './reorder.service';
import { CreateReorderRuleDto } from './dto/create-reorder-rule.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '../../common/enums';

@ApiTags('Reorder (JIT)')
@ApiBearerAuth()
@Controller('reorder')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReorderController {
  constructor(private readonly reorderService: ReorderService) {}

  @Post('rules')
  @Roles(Role.ADMIN, Role.STOCK_MAINTAINER, Role.PURCHASING_OFFICER)
  @ApiOperation({ summary: 'Create reorder rule' })
  createRule(@Body() dto: CreateReorderRuleDto) { return this.reorderService.createRule(dto); }

  @Patch('rules/:productId')
  @Roles(Role.ADMIN, Role.STOCK_MAINTAINER, Role.PURCHASING_OFFICER)
  @ApiOperation({ summary: 'Update reorder rule' })
  updateRule(@Param('productId') productId: string, @Body() dto: Partial<CreateReorderRuleDto>) {
    return this.reorderService.updateRule(productId, dto);
  }

  @Get('rules')
  @Roles(Role.ADMIN, Role.STOCK_MAINTAINER, Role.PURCHASING_OFFICER)
  @ApiOperation({ summary: 'List reorder rules' })
  getRules(@Query() pagination: PaginationDto) { return this.reorderService.getRules(pagination); }

  @Delete('rules/:productId')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete reorder rule' })
  deleteRule(@Param('productId') productId: string) { return this.reorderService.deleteRule(productId); }

  @Get('suggestions')
  @Roles(Role.ADMIN, Role.PURCHASING_OFFICER)
  @ApiOperation({ summary: 'List reorder suggestions' })
  @ApiQuery({ name: 'status', required: false })
  getSuggestions(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.reorderService.getSuggestions({ page: page || 1, limit: limit || 10, search, status });
  }

  @Patch('suggestions/:id/accept')
  @Roles(Role.ADMIN, Role.PURCHASING_OFFICER)
  @ApiOperation({ summary: 'Accept suggestion' })
  accept(@Param('id') id: string, @CurrentUser() user: any) { return this.reorderService.acceptSuggestion(id, user.userId); }

  @Patch('suggestions/:id/dismiss')
  @Roles(Role.ADMIN, Role.PURCHASING_OFFICER)
  @ApiOperation({ summary: 'Dismiss suggestion' })
  dismiss(@Param('id') id: string, @CurrentUser() user: any) { return this.reorderService.dismissSuggestion(id, user.userId); }

  @Post('check')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Manually trigger reorder check' })
  manualCheck() { return this.reorderService.checkReorderLevels(); }
}
