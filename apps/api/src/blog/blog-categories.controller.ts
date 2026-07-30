import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { BlogService } from './blog.service';
import { BlogCategoryDto } from './dto/blog-category.dto';

// Kontrak: apps/public-site/app/blog/page.tsx. SENGAJA PUBLIK tanpa auth untuk sekarang
// (keputusan user 2026-07-30) — lihat catatan di schema.prisma bagian "10. Blog".
@Controller('blog-categories')
export class BlogCategoriesController {
  constructor(private readonly blogService: BlogService) {}

  @Get()
  list() {
    return this.blogService.listCategories();
  }

  @Post()
  create(@Body() dto: BlogCategoryDto) {
    return this.blogService.createCategory(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: BlogCategoryDto) {
    return this.blogService.updateCategory(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id') id: string) {
    await this.blogService.deleteCategory(id);
  }
}
