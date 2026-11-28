import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { SightingsController } from './sightings.controller';
import { SightingsService } from './sightings.service';

@Module({
  imports: [NotificationsModule],
  controllers: [SightingsController],
  providers: [SightingsService],
  exports: [SightingsService],
})
export class SightingsModule {}
