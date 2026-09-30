import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { ReorderCategoryDto } from './dto/reorder-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  /**
   * Creates a new Category or Subcategory
   */
  async create(createCategoryDto: CreateCategoryDto) {
    const cleanData = JSON.parse(JSON.stringify(createCategoryDto));
    const { name, slug, parentId, ...rest } = cleanData;

    // Verify parent category if parentId is provided (sub-category creation)
    if (parentId) {
      const parent = await this.prisma.category.findUnique({
        where: { id: parentId },
      });
      if (!parent) {
        throw new NotFoundException(
          `Parent category with ID "${parentId}" not found`,
        );
      }
    }

    // Generate unique slug
    let finalSlug = this.slugify(slug || name);
    const existing = await this.prisma.category.findUnique({
      where: { slug: finalSlug },
    });
    if (existing) {
      finalSlug = `${finalSlug}-${Math.random().toString(36).substring(2, 6)}`;
    }

    const created = await this.prisma.category.create({
      data: {
        ...rest,
        name,
        slug: finalSlug,
        parentId: parentId || null,
      },
    });
    await this.cacheManager.clear();
    return created;
  }

  /**
   * Retrieves categories (supports flat, top-level, and nested arrays)
   */
  async findAll(query: { nested?: string; type?: 'parent' | 'subcategory' }) {
    // Return nested tree: Parents with their nested subcategories
    if (query.nested === 'true') {
      return this.prisma.category.findMany({
        where: { parentId: null },
        include: {
          subcategories: {
            include: {
              _count: {
                select: {
                  products: true,
                  subClassProducts: true,
                },
              },
            },
          },
          _count: {
            select: {
              products: true,
              subClassProducts: true,
            },
          },
        },
      });
    }

    // Return filtered flat list
    const where: any = {};
    if (query.type === 'parent') {
      where.parentId = null;
    } else if (query.type === 'subcategory') {
      where.parentId = { not: null };
    }

    return this.prisma.category.findMany({
      where,
      include: {
        parent: true,
        _count: {
          select: {
            products: true,
            subClassProducts: true,
          },
        },
      },
    });
  }

  /**
   * Retrieves a single Category by ID or Slug
   */
  async findOne(idOrSlug: string) {
    const category = await this.prisma.category.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        parent: true,
        subcategories: true,
      },
    });

    if (!category) {
      throw new NotFoundException(
        `Category/Subcategory "${idOrSlug}" not found`,
      );
    }

    return category;
  }

  /**
   * Updates an existing Category or Subcategory
   */
  async update(id: string, updateCategoryDto: UpdateCategoryDto) {
    // Verify category exists
    await this.findOne(id);

    const cleanData = JSON.parse(JSON.stringify(updateCategoryDto));
    const { name, slug, parentId, ...rest } = cleanData;

    // Verify parent category if parentId is updated
    if (parentId) {
      if (parentId === id) {
        throw new ConflictException('A category cannot be its own parent');
      }
      const parent = await this.prisma.category.findUnique({
        where: { id: parentId },
      });
      if (!parent) {
        throw new NotFoundException(
          `Parent category with ID "${parentId}" not found`,
        );
      }
    }

    // Generate slug if slug or name is updated
    let finalSlug;
    if (slug || name) {
      finalSlug = this.slugify(slug || name);
      const existing = await this.prisma.category.findFirst({
        where: {
          slug: finalSlug,
          NOT: { id },
        },
      });
      if (existing) {
        finalSlug = `${finalSlug}-${Math.random().toString(36).substring(2, 6)}`;
      }
    }

    const updated = await this.prisma.category.update({
      where: { id },
      data: {
        ...rest,
        ...(name && { name }),
        ...(finalSlug && { slug: finalSlug }),
        ...(parentId !== undefined && { parentId: parentId || null }),
      },
    });
    await this.cacheManager.clear();
    return updated;
  }

  /**
   * Removes a Category/Subcategory (Cascades subcategories automatically)
   */
  async remove(id: string) {
    await this.findOne(id);
    const removed = await this.prisma.category.delete({
      where: { id },
    });
    await this.cacheManager.clear();
    return removed;
  }

  /**
   * Rearranges categories (either parent or subcategories) based on the provided order.
   * Updates the `displayOrder` field for each category in a single transaction.
   */
  async reorder(reorderDto: ReorderCategoryDto) {
    const { categoryIds } = reorderDto;

    // Fetch all requested categories in one query
    const categories = await this.prisma.category.findMany({
      where: { id: { in: categoryIds } },
    });

    // Verify every provided ID actually exists
    if (categories.length !== categoryIds.length) {
      const foundIds = new Set(categories.map((c) => c.id));
      const missing = categoryIds.filter((id) => !foundIds.has(id));
      throw new NotFoundException(
        `Categories not found: ${missing.join(', ')}`,
      );
    }

    const areSubcategories = categories.every((c) => c.parentId !== null);
    const areParents = categories.every((c) => c.parentId === null);

    // Disallow mixing parent categories and subcategories in one request
    if (!areSubcategories && !areParents) {
      throw new BadRequestException(
        'Cannot mix parent categories and subcategories in a single reorder request',
      );
    }

    // For subcategories, all must belong to the same parent
    if (areSubcategories) {
      const uniqueParents = new Set(categories.map((c) => c.parentId));
      if (uniqueParents.size > 1) {
        throw new BadRequestException(
          'All subcategories in the reorder request must belong to the same parent category',
        );
      }
    }

    // Apply the new display order atomically
    await this.prisma.$transaction(
      categoryIds.map((id, index) =>
        this.prisma.category.update({
          where: { id },
          data: { displayOrder: index },
        }),
      ),
    );

    await this.cacheManager.clear();

    // Return categories in their updated order
    return this.prisma.category.findMany({
      where: { id: { in: categoryIds } },
      include: {
        parent: true,
        _count: {
          select: {
            products: true,
            subClassProducts: true,
          },
        },
      },
      orderBy: { displayOrder: 'asc' },
    });
  }

  /**
   * Helper to format slugs
   */
  private slugify(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
}
