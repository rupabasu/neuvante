import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';

@Injectable()
export class BrandsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  async findAll() {
    return this.prisma.brand.findMany({
      include: {
        _count: { select: { products: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const brand = await this.prisma.brand.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });
    if (!brand) throw new NotFoundException(`Brand "${id}" not found`);
    return brand;
  }

  async create(dto: CreateBrandDto) {
    const slug = this.slugify(dto.name);

    const existingName = await this.prisma.brand.findUnique({ where: { name: dto.name } });
    if (existingName) throw new ConflictException(`Brand "${dto.name}" already exists`);

    let finalSlug = slug;
    const existingSlug = await this.prisma.brand.findUnique({ where: { slug } });
    if (existingSlug) {
      finalSlug = `${slug}-${Math.random().toString(36).substring(2, 6)}`;
    }

    const created = await this.prisma.brand.create({
      data: {
        name: dto.name,
        slug: finalSlug,
        logoUrl: dto.logoUrl || null,
      },
    });
    await this.cacheManager.clear();
    return created;
  }

  async update(id: string, dto: UpdateBrandDto) {
    await this.findOne(id);

    const data: any = {};
    if (dto.name) {
      // Check name uniqueness (excluding self)
      const existing = await this.prisma.brand.findFirst({
        where: { name: dto.name, NOT: { id } },
      });
      if (existing) throw new ConflictException(`Brand name "${dto.name}" is already taken`);
      data.name = dto.name;
      data.slug = this.slugify(dto.name);
    }
    if (dto.logoUrl !== undefined) {
      data.logoUrl = dto.logoUrl || null;
    }

    const updated = await this.prisma.brand.update({ where: { id }, data });
    await this.cacheManager.clear();
    return updated;
  }

  async remove(id: string) {
    await this.findOne(id);
    // Products keep brandId as null via onDelete: SetNull
    const removed = await this.prisma.brand.delete({ where: { id } });
    await this.cacheManager.clear();
    return removed;
  }

  private slugify(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
}
