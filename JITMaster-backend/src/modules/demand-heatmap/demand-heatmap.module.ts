import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DemandHeatmapController } from './demand-heatmap.controller';
import { DemandHeatmapService } from './demand-heatmap.service';
import { DemandRecord, DemandRecordSchema } from './schemas/demand-record.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: DemandRecord.name, schema: DemandRecordSchema }])],
  controllers: [DemandHeatmapController],
  providers: [DemandHeatmapService],
  exports: [DemandHeatmapService],
})
export class DemandHeatmapModule {}
