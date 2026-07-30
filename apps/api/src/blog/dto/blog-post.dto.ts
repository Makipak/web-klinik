import { IsIn, IsOptional, IsString, MinLength } from 'class-validator';

// PostPayload di kontrak FE — dipakai untuk POST maupun PATCH /blog-posts (full-replace, bukan
// partial, sesuai catatan di apps/public-site/app/blog/page.tsx).
export class BlogPostDto {
  @IsString()
  @MinLength(1)
  title!: string;

  @IsString()
  @MinLength(1)
  slug!: string;

  @IsString()
  categoryId!: string;

  @IsString()
  excerpt!: string;

  @IsString()
  content!: string;

  @IsOptional()
  @IsString()
  thumbnailUrl?: string;

  // Persis 2 string ini (lowercase) — kontrak FE, lihat StatusBadge/BlogStatus di blog/page.tsx.
  @IsIn(['draft', 'published'])
  status!: 'draft' | 'published';
}
