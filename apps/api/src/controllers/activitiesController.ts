import { ActivityService } from '../services/activityService';
import { asyncHandler } from '../utils/asyncHandler';

export class ActivitiesController {
  constructor(private readonly service: ActivityService) {}

  list = asyncHandler(async (req, res) => {
    const result = await this.service.listActivities(req.query);
    res.json(result);
  });

  show = asyncHandler(async (req, res) => {
    const activity = await this.service.getActivity(Number(req.params.id));
    res.json(activity);
  });

  create = asyncHandler(async (req, res) => {
    const activity = await this.service.createActivity(req.body);
    res.status(201).json(activity);
  });

  update = asyncHandler(async (req, res) => {
    const activity = await this.service.updateActivity(Number(req.params.id), req.body);
    res.json(activity);
  });

  similar = asyncHandler(async (req, res) => {
    const items = await this.service.recommendSimilar(Number(req.params.id));
    res.json(items);
  });
}
