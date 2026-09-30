import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateContactDto } from './dto/create-contact.dto';
import { MessageType } from '@prisma/client';

@Injectable()
export class ContactService {
  constructor(private readonly prisma: PrismaService) { }

  async create(dto: CreateContactDto) {
    return this.prisma.message.create({
      data: {
        ...dto,
        type: MessageType.CONTACT,
      },
    });
  }
}
