import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { LotStatus, UserRole } from '@prisma/client';
import { Roles } from '../../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { CreateLotDto } from './dto/create-lot.dto';
import { MergeLotDto } from './dto/merge-lot.dto';
import { RepriceLotDto } from './dto/reprice-lot.dto';
import { LotsService } from './lots.service';

@ApiTags('Admin Lots')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
@Controller('admin/lots')
export class LotsController {
  constructor(private readonly lotsService: LotsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new stock lot in PENDING status' })
  async create(@Body() dto: CreateLotDto) {
    return this.lotsService.create(dto);
  }

  @Post(':id/confirm')
  @ApiOperation({ summary: 'Confirm lot & credit inventory liquid stock' })
  async confirm(@Param('id') id: string) {
    return this.lotsService.confirm(id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all lots with search, status filters, and pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, enum: LotStatus })
  @ApiQuery({ name: 'productId', required: false, type: String })
  async findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('status') status?: LotStatus,
    @Query('productId') productId?: string,
  ) {
    return this.lotsService.findAll({
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 15,
      search,
      status,
      productId,
    });
  }

  @Get('inventory')
  @ApiOperation({ summary: 'Get product inventory summary for the Inventory page' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: String })
  async getInventorySummary(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.lotsService.getInventorySummary({
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
      search,
      status,
    });
  }

  @Get('product/:productId')
  @ApiOperation({ summary: 'Get all lots for a specific product' })
  async findProductLots(@Param('productId') productId: string) {
    return this.lotsService.findProductLots(productId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get details of a single lot' })
  async findOne(@Param('id') id: string) {
    return this.lotsService.findOne(id);
  }

  @Post('product/:productId/set-active/:lotItemId')
  @ApiOperation({ summary: 'Manually set active lot item for a product' })
  async setActiveLotItem(
    @Param('productId') productId: string,
    @Param('lotItemId') lotItemId: string,
  ) {
    return this.lotsService.setActiveLotItem(productId, lotItemId);
  }

  @Post('items/:lotItemId/merge')
  @ApiOperation({ summary: 'Merge remaining ML from a lot into another lot' })
  async mergeLotItem(
    @Param('lotItemId') lotItemId: string,
    @Body() dto: MergeLotDto,
  ) {
    return this.lotsService.mergeLotItem(lotItemId, dto);
  }

  @Patch('items/:lotItemId/reprice')
  @ApiOperation({ summary: 'Match product selling price to a newer lot' })
  async repriceLotItem(
    @Param('lotItemId') lotItemId: string,
    @Body() dto: RepriceLotDto,
  ) {
    return this.lotsService.repriceLotItem(lotItemId, dto);
  }
}
