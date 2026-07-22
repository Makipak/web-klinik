import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePoliDto } from './dto/create-poli.dto';

@Injectable()
export class PoliService {
  constructor(private readonly prisma: PrismaService) {}

  list(tenantId: string) {
    return this.prisma.poli.findMany({ where: { tenantId }, orderBy: { name: 'asc' } });
  }

  async create(tenantId: string, dto: CreatePoliDto) {
    try {
      return await this.prisma.poli.create({ data: { tenantId, ...dto } });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('Poli dengan nama tersebut sudah ada');
      }
      throw err;
    }
  }
}
