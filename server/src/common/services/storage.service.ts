import { Injectable, InternalServerErrorException } from '@nestjs/common';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class StorageService {
  private readonly uploadDir = path.join(process.cwd(), 'uploads');

  async saveFile(file: any, folder = 'general'): Promise<{ url: string; key: string }> {
    try {
      const targetDir = path.join(this.uploadDir, folder);
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      const fileExtension = path.extname(file.originalname);
      const uniqueFilename = `${crypto.randomUUID()}${fileExtension}`;
      const filePath = path.join(targetDir, uniqueFilename);

      await fs.promises.writeFile(filePath, file.buffer);

      // Store only the relative path — never a hardcoded host
      const key = `uploads/${folder}/${uniqueFilename}`;
      const url = `/uploads/${folder}/${uniqueFilename}`;

      return { url, key };
    } catch (error) {
      throw new InternalServerErrorException(`Failed to save file: ${error.message}`);
    }
  }

  async deleteFile(key: string): Promise<void> {
    try {
      // Key format: 'uploads/products/xyz.jpg'
      const filePath = path.join(process.cwd(), key);
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
      }
    } catch (error) {
      // Warn but don't fail operation
      console.warn(`Could not delete file from disk: ${key}. Error: ${error.message}`);
    }
  }
}
