import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ProductsModule } from './modules/products/products.module';
import { StockModule } from './modules/stock/stock.module';
import { SuppliersModule } from './modules/suppliers/suppliers.module';
import { PurchaseRequestsModule } from './modules/purchase-requests/purchase-requests.module';
import { PurchaseOrdersModule } from './modules/purchase-orders/purchase-orders.module';
import { ReorderModule } from './modules/reorder/reorder.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { DemandHeatmapModule } from './modules/demand-heatmap/demand-heatmap.module';
import { ReportsModule } from './modules/reports/reports.module';
import { ChatbotModule } from './modules/chatbot/chatbot.module';
import { EmailModule } from './modules/email/email.module';
import { SalesModule } from './modules/sales/sales.module';
import { SalesReturnsModule } from './modules/sales-returns/sales-returns.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRoot(process.env.MONGODB_URI || 'mongodb://localhost:27017/jitmaster', {
      maxPoolSize: 20,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    }),
    EventEmitterModule.forRoot(),
    EmailModule,
    AuthModule,
    UsersModule,
    ProductsModule,
    StockModule,
    SuppliersModule,
    PurchaseRequestsModule,
    PurchaseOrdersModule,
    ReorderModule,
    NotificationsModule,
    DashboardModule,
    DemandHeatmapModule,
    ReportsModule,
    ChatbotModule,
    SalesModule,
    SalesReturnsModule,
  ],
})
export class AppModule {}
