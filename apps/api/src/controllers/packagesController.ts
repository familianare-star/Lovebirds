import { PackageService } from '../services/packageService';
import { asyncHandler } from '../utils/asyncHandler';

export class PackagesController {
  constructor(private readonly service: PackageService) {}

  list = asyncHandler(async (_req, res) => {
    const packages = await this.service.listActive();
    res.json(packages);
  });

  checkout = asyncHandler(async (req, res) => {
    const session = await this.service.createCheckoutSession(req.user!.id, req.body);
    res.json(session);
  });
}
