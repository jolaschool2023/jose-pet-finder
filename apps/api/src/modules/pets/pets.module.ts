import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { SightingsModule } from '../sightings/sightings.module';
import { PetsController } from './pets.controller';
import { PetsService } from './pets.service';

@Module({
  imports: [NotificationsModule, SightingsModule],
  controllers: [PetsController],
  providers: [PetsService],
  exports: [PetsService],
})
export class PetsModule {}
