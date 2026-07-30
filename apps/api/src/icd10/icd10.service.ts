import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const SEARCH_LIMIT = 20;

@Injectable()
export class Icd10Service {
  constructor(private readonly prisma: PrismaService) {}

  async search(query: string) {
    const q = query?.trim();
    if (!q) return [];

    const results = await this.prisma.icd10Code.findMany({
      where: {
        OR: [{ code: { contains: q, mode: 'insensitive' } }, { name: { contains: q, mode: 'insensitive' } }],
      },
      orderBy: { code: 'asc' },
      take: SEARCH_LIMIT,
    });

    // Kecocokan awalan kode (mis. ketik "J0" -> J00 duluan) diprioritaskan di atas kecocokan nama.
    const lowerQ = q.toLowerCase();
    return results.sort((a, b) => {
      const aRank = a.code.toLowerCase().startsWith(lowerQ) ? 0 : 1;
      const bRank = b.code.toLowerCase().startsWith(lowerQ) ? 0 : 1;
      return aRank - bRank;
    });
  }
}
