import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { MessageType } from '@prisma/client';

@Injectable()
export class ContactService {
  constructor(private readonly prisma: PrismaService) { }

  async findAll() {
    return this.prisma.message.findMany({
      where: {
        type: MessageType.CONTACT,
      },
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        name: true,
        email: true,
        message: true,
        createdAt: true,
      }
    });
  }

  async findOne(id: number) {
    const contact = await this.prisma.message.findUnique({
      where: { id, type: MessageType.CONTACT },
      select: {
        id: true,
        name: true,
        email: true,
        message: true,
        createdAt: true,
        updatedAt: true,
      } 
    });
    if (!contact) {
      throw new NotFoundException(`Contact with ID ${id} not found`);
    }
    return contact;
  }

  async remove(id: number) {
    const contact = await this.prisma.message.delete({
      where: { id, type: MessageType.CONTACT },
    });
    if (!contact) {
      throw new NotFoundException(`Contact with ID ${id} not found`);
    }
    return contact;
  }
}
