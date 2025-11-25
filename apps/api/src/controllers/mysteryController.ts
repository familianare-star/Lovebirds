import { MysteryDateService } from '../services/mysteryDateService';
import { asyncHandler } from '../utils/asyncHandler';

export class MysteryController {
  constructor(private readonly service: MysteryDateService) {}

  generate = asyncHandler(async (req, res) => {
    const plan = await this.service.generate(req.user!, req.body);
    res.json(plan);
  });
}
