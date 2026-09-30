import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { FragranceAttributesService } from './fragrance-attributes.service';
// import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard'; // Add if needed based on app config
// import { RolesGuard } from '../../auth/guards/roles.guard';
// import { Roles } from '../../auth/decorators/roles.decorator';

// @UseGuards(JwtAuthGuard, RolesGuard)
// @Roles('ADMIN', 'SUPER_ADMIN')
@Controller('admin/fragrance-attributes')
export class FragranceAttributesController {
  constructor(private readonly service: FragranceAttributesService) {}

  @Get()
  async findAll() {
    return this.service.findAll();
  }

  // Seasons
  @Post('seasons')
  async createSeason(@Body() body: { name: string }) {
    return this.service.createSeason(body.name);
  }

  @Patch('seasons/:id')
  async updateSeason(@Param('id') id: string, @Body() body: { name: string }) {
    return this.service.updateSeason(id, body.name);
  }

  @Delete('seasons/:id')
  async deleteSeason(@Param('id') id: string, @Query('cascade') cascade: string) {
    return this.service.deleteSeason(id, cascade === 'true');
  }

  // Occasions
  @Post('occasions')
  async createOccasion(@Body() body: { name: string }) {
    return this.service.createOccasion(body.name);
  }

  @Patch('occasions/:id')
  async updateOccasion(@Param('id') id: string, @Body() body: { name: string }) {
    return this.service.updateOccasion(id, body.name);
  }

  @Delete('occasions/:id')
  async deleteOccasion(@Param('id') id: string, @Query('cascade') cascade: string) {
    return this.service.deleteOccasion(id, cascade === 'true');
  }

  // Scent Profiles
  @Post('scent-profiles')
  async createScentProfile(@Body() body: { name: string }) {
    return this.service.createScentProfile(body.name);
  }

  @Patch('scent-profiles/:id')
  async updateScentProfile(@Param('id') id: string, @Body() body: { name: string }) {
    return this.service.updateScentProfile(id, body.name);
  }

  @Delete('scent-profiles/:id')
  async deleteScentProfile(@Param('id') id: string, @Query('cascade') cascade: string) {
    return this.service.deleteScentProfile(id, cascade === 'true');
  }
}
