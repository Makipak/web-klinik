import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { BlogService } from './blog.service';
import { BlogPostDto } from './dto/blog-post.dto';

// Kontrak: apps/public-site/app/blog/page.tsx. SENGAJA PUBLIK tanpa auth untuk sekarang
// (keputusan user 2026-07-30) — lihat catatan di schema.prisma bagian "10. Blog".
@Controller('blog-posts')
export class BlogPostsController {
  constructor(private readonly blogService: BlogService) {}

  // page/limit SELALU dikirim FE (lihat kontrak) — default cuma jaga-jaga kalau dipanggil manual.
  @Get()
  list(
    @Query('page') page = '1',
    @Query('limit') limit = '10',
    @Query('categoryId') categoryId?: string,
    @Query('search') search?: string,
  ) {
    return this.blogService.listPosts(Number(page), Number(limit), categoryId, search);
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.blogService.getPost(id);
  }

  @Post()
  create(@Body() dto: BlogPostDto) {
    return this.blogService.createPost(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: BlogPostDto) {
    return this.blogService.updatePost(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id') id: string) {
    await this.blogService.deletePost(id);
  }
}
