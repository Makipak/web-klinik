import { Module } from '@nestjs/common';
import { BlogCategoriesController } from './blog-categories.controller';
import { BlogPostsController } from './blog-posts.controller';
import { BlogService } from './blog.service';

@Module({
  controllers: [BlogCategoriesController, BlogPostsController],
  providers: [BlogService],
})
export class BlogModule {}
