import { Module } from '@nestjs/common';
import { DecantConfigsService } from './decant-configs.service';
import { DecantConfigsController } from './decant-configs.controller';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [DecantConfigsController],
  providers: [DecantConfigsService],
  exports: [DecantConfigsService],
})
export class DecantConfigsModule {}
