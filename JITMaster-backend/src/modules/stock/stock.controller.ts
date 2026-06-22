import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
} from '@nestjs/swagger';
import { StockService } from './stock.service';
import { StockInDto } from './dto/stock-in.dto';
import { StockOutDto } from './dto/stock-out.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '../../common/enums';

@ApiTags('Stock')
@ApiBearerAuth()
@Controller('stock')
@UseGuards(JwtAuthGuard, RolesGuard)
export class StockController {
  constructor(private readonly stockService: StockService) {}

  @Post('in')
  @Roles(Role.ADMIN, Role.STOCK_MAINTAINER)
  @ApiOperation({ summary: 'Record stock-in transaction' })
  stockIn(@Body() stockInDto: StockInDto, @CurrentUser() user: any) {
    return this.stockService.stockIn(stockInDto, user.userId);
  }

  @Post('out')
  @Roles(Role.ADMIN, Role.STOCK_MAINTAINER)
  @ApiOperation({ summary: 'Record stock-out transaction' })
  stockOut(@Body() stockOutDto: StockOutDto, @CurrentUser() user: any) {
    return this.stockService.stockOut(stockOutDto, user.userId);
  }

  @Get('transactions')
  @ApiOperation({ summary: 'List stock transactions with filters' })
  @ApiQuery({ name: 'type', required: false, enum: ['stock-in', 'stock-out'] })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'productId', required: false })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  getTransactions(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('type') type?: string,
    @Query('category') category?: string,
    @Query('productId') productId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.stockService.getTransactions({
      page: page || 1,
      limit: limit || 10,
      search,
      type,
      category,
      productId,
      startDate,
      endDate,
    });
  }

  @Get('transactions/stats')
  @ApiOperation({ summary: 'Get transaction statistics' })
  getStats() {
    return this.stockService.getTransactionStats();
  }

  @Get('transactions/:id')
  @ApiOperation({ summary: 'Get transaction by ID' })
  getTransaction(@Param('id') id: string) {
    return this.stockService.getTransactionById(id);
  }
}
