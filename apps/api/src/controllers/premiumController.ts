import { PremiumService } from '../services/premiumService';
import { asyncHandler } from '../utils/asyncHandler';

export class PremiumController {
  constructor(private readonly service: PremiumService) {}

  checkout = asyncHandler(async (req, res) => {
    const session = await this.service.createCheckoutSession(req.user!, req.body);
    res.json(session);
  });
}
