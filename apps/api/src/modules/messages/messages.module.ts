import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { SightingsModule } from '../sightings/sightings.module';
import { MessagesController } from './messages.controller';
import { MessagesService } from './messages.service';

@Module({
  imports: [NotificationsModule, SightingsModule],
  controllers: [MessagesController],
  providers: [MessagesService],
  exports: [MessagesService],
})
export class MessagesModule {}
