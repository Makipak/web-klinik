import { IsString, MinLength } from 'class-validator';

// Body PATCH juga full-replace (bukan partial) sesuai kontrak FE — { name, slug } selalu
// dikirim lengkap, jadi satu DTO ini dipakai buat create MAUPUN update.
export class BlogCategoryDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsString()
  @MinLength(1)
  slug!: string;
}
