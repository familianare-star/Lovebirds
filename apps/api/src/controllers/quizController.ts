import { QuizService } from '../services/quizService';
import { asyncHandler } from '../utils/asyncHandler';

export class QuizController {
  constructor(private readonly service: QuizService) {}

  submit = asyncHandler(async (req, res) => {
    const result = await this.service.submit(req.user!.id, req.body);
    res.json(result);
  });
}
