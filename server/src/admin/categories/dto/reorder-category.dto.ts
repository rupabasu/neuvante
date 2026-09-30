import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString } from 'class-validator';

export class ReorderCategoryDto {
  @ApiProperty({
    type: [String],
    description:
      'Array of category IDs in the desired order (parent or subcategory IDs). This will update the `displayOrder` field for each category.',
    example: [
      '69292bb3-6215-4b71-9a13-c4a396bf77f1',
      'd47ac10b-58cc-4372-a567-0e02b2c3d479',
    ],
  })
  @IsArray()
  @IsString({ each: true })
  categoryIds: string[];
}