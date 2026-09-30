import { Module } from '@nestjs/common';
import { FragranceAttributesController } from './fragrance-attributes.controller';
import { FragranceAttributesService } from './fragrance-attributes.service';

@Module({
  controllers: [FragranceAttributesController],
  providers: [FragranceAttributesService],
})
export class FragranceAttributesModule {}
