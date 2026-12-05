import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('Catalog')
@Controller('skills')
export class SkillsController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List active maritime skills catalog' })
  async listSkills() {
    const data = await this.prisma.skill.findMany({
      where: { isActive: true },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
    return { data };
  }

  @Public()
  @Get('categories')
  @ApiOperation({ summary: 'List active technical service categories' })
  async listServiceCategories() {
    const data = await this.prisma.technicalServiceCategory.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
    return { data };
  }
}

