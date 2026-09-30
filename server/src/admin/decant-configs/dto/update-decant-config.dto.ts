import { PartialType } from '@nestjs/swagger';
import { CreateDecantConfigDto } from './create-decant-config.dto';

export class UpdateDecantConfigDto extends PartialType(CreateDecantConfigDto) {}
