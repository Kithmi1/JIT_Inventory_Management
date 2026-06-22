import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ScheduleModule } from '@nestjs/schedule';
import { ReorderController } from './reorder.controller';
import { ReorderService } from './reorder.service';
import { ReorderRule, ReorderRuleSchema } from './schemas/reorder-rule.schema';
import { ReorderSuggestion, ReorderSuggestionSchema } from './schemas/reorder-suggestion.schema';
import { Product, ProductSchema } from '../products/schemas/product.schema';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    MongooseModule.forFeature([
      { name: ReorderRule.name, schema: ReorderRuleSchema },
      { name: ReorderSuggestion.name, schema: ReorderSuggestionSchema },
      { name: Product.name, schema: ProductSchema },
    ]),
  ],
  controllers: [ReorderController],
  providers: [ReorderService],
  exports: [ReorderService],
})
export class ReorderModule {}
