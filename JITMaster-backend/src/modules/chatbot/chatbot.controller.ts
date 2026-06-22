import { Controller, Post, Get, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ChatbotService } from './chatbot.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Chatbot')
@ApiBearerAuth()
@Controller('chatbot')
@UseGuards(JwtAuthGuard)
export class ChatbotController {
  constructor(private readonly chatbotService: ChatbotService) {}

  @Post('query')
  @ApiOperation({ summary: 'Send a query to the AI chatbot' })
  query(@Body() body: { message: string }, @CurrentUser() user: any) {
    return this.chatbotService.query(body.message, user.role);
  }

  @Get('suggestions')
  @ApiOperation({ summary: 'Get suggested queries based on role' })
  suggestions(@CurrentUser() user: any) {
    return this.chatbotService.getSuggestions(user.role);
  }
}
