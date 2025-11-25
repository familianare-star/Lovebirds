import { v4 as uuid } from 'uuid';
import { storage } from '../config/clients';
import { env } from '../config/env';

export class StorageService {
  private readonly bucket = storage.bucket(env.GCS_BUCKET);

  async getSignedUploadUrl(folder: 'avatars' | 'activities', contentType: string) {
    const fileName = `${folder}/${uuid()}`;
    const file = this.bucket.file(fileName);
    const [url] = await file.getSignedUrl({
      version: 'v4',
      action: 'write',
      expires: Date.now() + 15 * 60 * 1000,
      contentType,
    });
    return { url, path: `https://storage.googleapis.com/${env.GCS_BUCKET}/${fileName}` };
  }
}
