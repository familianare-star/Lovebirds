import { FavoritesService } from '../services/favoritesService';
import { asyncHandler } from '../utils/asyncHandler';

export class FavoritesController {
  constructor(private readonly service: FavoritesService) {}

  list = asyncHandler(async (req, res) => {
    const favorites = await this.service.list(req.user!.id);
    res.json(favorites);
  });

  toggle = asyncHandler(async (req, res) => {
    const result = await this.service.toggle(req.user!.id, req.body);
    res.json(result);
  });
}
