import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class FragranceAttributesService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    const [seasons, occasions, scentProfiles] = await Promise.all([
      this.prisma.season.findMany({ orderBy: { displayOrder: 'asc' } }),
      this.prisma.occasion.findMany({ orderBy: { displayOrder: 'asc' } }),
      this.prisma.scentProfile.findMany({ orderBy: { displayOrder: 'asc' } }),
    ]);

    return { seasons, occasions, scentProfiles };
  }

  // --- SEASONS ---
  async createSeason(name: string) {
    if (!name?.trim()) throw new BadRequestException('Name is required');
    return this.prisma.season.create({ data: { name: name.trim() } });
  }

  async updateSeason(id: string, name: string) {
    if (!name?.trim()) throw new BadRequestException('Name is required');
    return this.prisma.season.update({ where: { id }, data: { name: name.trim() } });
  }

  async deleteSeason(id: string, cascade: boolean) {
    const season = await this.prisma.season.findUnique({ where: { id } });
    if (!season) throw new BadRequestException('Season not found');

    if (cascade) {
      // Remove from all products
      await this.prisma.$executeRaw`UPDATE "products" SET "seasons" = array_remove("seasons", ${season.name})`;
    }

    return this.prisma.season.delete({ where: { id } });
  }

  // --- OCCASIONS ---
  async createOccasion(name: string) {
    if (!name?.trim()) throw new BadRequestException('Name is required');
    return this.prisma.occasion.create({ data: { name: name.trim() } });
  }

  async updateOccasion(id: string, name: string) {
    if (!name?.trim()) throw new BadRequestException('Name is required');
    return this.prisma.occasion.update({ where: { id }, data: { name: name.trim() } });
  }

  async deleteOccasion(id: string, cascade: boolean) {
    const occasion = await this.prisma.occasion.findUnique({ where: { id } });
    if (!occasion) throw new BadRequestException('Occasion not found');

    if (cascade) {
      await this.prisma.$executeRaw`UPDATE "products" SET "occasions" = array_remove("occasions", ${occasion.name})`;
    }

    return this.prisma.occasion.delete({ where: { id } });
  }

  // --- SCENT PROFILES ---
  async createScentProfile(name: string) {
    if (!name?.trim()) throw new BadRequestException('Name is required');
    return this.prisma.scentProfile.create({ data: { name: name.trim() } });
  }

  async updateScentProfile(id: string, name: string) {
    if (!name?.trim()) throw new BadRequestException('Name is required');
    return this.prisma.scentProfile.update({ where: { id }, data: { name: name.trim() } });
  }

  async deleteScentProfile(id: string, cascade: boolean) {
    const profile = await this.prisma.scentProfile.findUnique({ where: { id } });
    if (!profile) throw new BadRequestException('Scent profile not found');

    if (cascade) {
      await this.prisma.$executeRaw`UPDATE "products" SET "scent_profile" = array_remove("scent_profile", ${profile.name})`;
    }

    return this.prisma.scentProfile.delete({ where: { id } });
  }
}
