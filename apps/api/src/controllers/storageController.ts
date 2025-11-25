import { StorageService } from '../services/storageService';
import { asyncHandler } from '../utils/asyncHandler';
import { z } from 'zod';

const uploadSchema = z.object({
  folder: z.enum(['avatars', 'activities']),
  contentType: z.string(),
});

export class StorageController {
  constructor(private readonly service: StorageService) {}

  getSignedUrl = asyncHandler(async (req, res) => {
    const data = uploadSchema.parse(req.body);
    const result = await this.service.getSignedUploadUrl(data.folder, data.contentType);
    res.json(result);
  });
}
