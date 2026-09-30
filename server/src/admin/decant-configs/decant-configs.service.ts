import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateDecantConfigDto } from './dto/create-decant-config.dto';
import { UpdateDecantConfigDto } from './dto/update-decant-config.dto';

@Injectable()
export class DecantConfigsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get all decant configurations ordered by displayOrder and ml
   */
  async findAll() {
    const configs = await this.prisma.decantConfig.findMany({
      orderBy: [
        { displayOrder: 'asc' },
        { ml: 'asc' },
      ],
    });

    return configs.map((c) => ({
      ...c,
      bottlePrice: Number(c.bottlePrice),
      profitMargin: Number(c.profitMargin),
    }));
  }

  /**
   * Get a single decant configuration by ID
   */
  async findOne(id: string) {
    const config = await this.prisma.decantConfig.findUnique({
      where: { id },
    });

    if (!config) {
      throw new NotFoundException(`Decant configuration with ID ${id} not found`);
    }

    return {
      ...config,
      bottlePrice: Number(config.bottlePrice),
      profitMargin: Number(config.profitMargin),
    };
  }

  /**
   * Create a new decant configuration rule
   */
  async create(dto: CreateDecantConfigDto) {
    const existing = await this.prisma.decantConfig.findUnique({
      where: { ml: dto.ml },
    });

    if (existing) {
      throw new ConflictException(`Decant rule for ${dto.ml}ml already exists`);
    }

    const config = await this.prisma.decantConfig.create({
      data: {
        ml: dto.ml,
        bottlePrice: dto.bottlePrice,
        profitMargin: dto.profitMargin,
        isActive: dto.isActive !== undefined ? dto.isActive : true,
        displayOrder: dto.displayOrder !== undefined ? dto.displayOrder : 0,
      },
    });

    return {
      ...config,
      bottlePrice: Number(config.bottlePrice),
      profitMargin: Number(config.profitMargin),
    };
  }

  /**
   * Update an existing decant configuration rule
   */
  async update(id: string, dto: UpdateDecantConfigDto) {
    await this.findOne(id);

    if (dto.ml !== undefined) {
      const existing = await this.prisma.decantConfig.findFirst({
        where: {
          ml: dto.ml,
          NOT: { id },
        },
      });

      if (existing) {
        throw new ConflictException(`Decant rule for ${dto.ml}ml already exists`);
      }
    }

    const config = await this.prisma.decantConfig.update({
      where: { id },
      data: {
        ...(dto.ml !== undefined && { ml: dto.ml }),
        ...(dto.bottlePrice !== undefined && { bottlePrice: dto.bottlePrice }),
        ...(dto.profitMargin !== undefined && { profitMargin: dto.profitMargin }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(dto.displayOrder !== undefined && { displayOrder: dto.displayOrder }),
      },
    });

    return {
      ...config,
      bottlePrice: Number(config.bottlePrice),
      profitMargin: Number(config.profitMargin),
    };
  }

  /**
   * Remove a decant configuration rule
   */
  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.decantConfig.delete({
      where: { id },
    });
  }

  /**
   * Ensure default decant configurations exist (3ml, 5ml, 10ml)
   */
  async ensureDefaults() {
    const count = await this.prisma.decantConfig.count();
    if (count === 0) {
      const defaults = [
        { ml: 3, bottlePrice: 39.0, profitMargin: 39.0, isActive: true, displayOrder: 1 },
        { ml: 5, bottlePrice: 45.0, profitMargin: 35.0, isActive: true, displayOrder: 2 },
        { ml: 10, bottlePrice: 60.0, profitMargin: 30.0, isActive: true, displayOrder: 3 },
      ];

      for (const item of defaults) {
        await this.prisma.decantConfig.create({ data: item });
      }
    }
  }
}
