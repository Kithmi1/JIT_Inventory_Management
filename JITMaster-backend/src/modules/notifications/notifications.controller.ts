import { Controller, Get, Patch, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Notifications')
@ApiBearerAuth()
@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notifService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'Get notifications for current user' })
  getAll(@CurrentUser() user: any, @Query() pagination: PaginationDto) {
    return this.notifService.getForUser(user.userId, pagination);
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread count' })
  getUnread(@CurrentUser() user: any) { return this.notifService.getUnreadCount(user.userId); }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark as read' })
  markRead(@Param('id') id: string) { return this.notifService.markAsRead(id); }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all as read' })
  markAllRead(@CurrentUser() user: any) { return this.notifService.markAllAsRead(user.userId); }
}
