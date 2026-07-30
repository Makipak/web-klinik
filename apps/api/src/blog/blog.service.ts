import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BlogCategoryDto } from './dto/blog-category.dto';
import { BlogPostDto } from './dto/blog-post.dto';

@Injectable()
export class BlogService {
  constructor(private readonly prisma: PrismaService) {}

  // --- Kategori ---

  async listCategories() {
    const categories = await this.prisma.blogCategory.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { posts: true } } },
    });
    return categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug, postCount: c._count.posts }));
  }

  async createCategory(dto: BlogCategoryDto) {
    try {
      return await this.prisma.blogCategory.create({ data: dto });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new BadRequestException('Slug kategori tersebut sudah dipakai');
      }
      throw err;
    }
  }

  async updateCategory(id: string, dto: BlogCategoryDto) {
    await this.assertCategoryExists(id);
    try {
      return await this.prisma.blogCategory.update({ where: { id }, data: dto });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new BadRequestException('Slug kategori tersebut sudah dipakai');
      }
      throw err;
    }
  }

  // Kontrak FE: 400 + { message } kalau kategori masih dipakai artikel — bukan auto-cascade.
  async deleteCategory(id: string) {
    await this.assertCategoryExists(id);
    const postCount = await this.prisma.blogPost.count({ where: { categoryId: id } });
    if (postCount > 0) {
      throw new BadRequestException('Kategori ini masih dipakai oleh artikel, tidak bisa dihapus');
    }
    await this.prisma.blogCategory.delete({ where: { id } });
  }

  private async assertCategoryExists(id: string) {
    const category = await this.prisma.blogCategory.findUnique({ where: { id } });
    if (!category) throw new NotFoundException('Kategori tidak ditemukan');
  }

  // --- Artikel ---

  async listPosts(page: number, limit: number, categoryId?: string, search?: string) {
    const where: Prisma.BlogPostWhereInput = {
      ...(categoryId ? { categoryId } : {}),
      ...(search ? { title: { contains: search, mode: 'insensitive' } } : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.blogPost.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.blogPost.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async getPost(id: string) {
    const post = await this.prisma.blogPost.findUnique({ where: { id } });
    if (!post) throw new NotFoundException('Artikel tidak ditemukan');
    return post;
  }

  async createPost(dto: BlogPostDto) {
    await this.assertCategoryExists(dto.categoryId);
    try {
      return await this.prisma.blogPost.create({ data: dto });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new BadRequestException('Slug artikel tersebut sudah dipakai');
      }
      throw err;
    }
  }

  async updatePost(id: string, dto: BlogPostDto) {
    await this.getPost(id);
    await this.assertCategoryExists(dto.categoryId);
    try {
      return await this.prisma.blogPost.update({ where: { id }, data: dto });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new BadRequestException('Slug artikel tersebut sudah dipakai');
      }
      throw err;
    }
  }

  async deletePost(id: string) {
    await this.getPost(id);
    await this.prisma.blogPost.delete({ where: { id } });
  }
}
