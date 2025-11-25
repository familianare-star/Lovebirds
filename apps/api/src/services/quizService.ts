import { z } from 'zod';
import { ActivityService } from './activityService';
import { UserService } from './userService';

const quizSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string(),
        answer: z.string(),
      }),
    )
    .length(10),
});

export class QuizService {
  constructor(
    private readonly userService: UserService,
    private readonly activityService: ActivityService,
  ) {}

  async submit(userId: number, payload: unknown) {
    const data = quizSchema.parse(payload);
    const answerRecord = Object.fromEntries(
      data.answers.map(item => [item.questionId, item.answer]),
    );
    await this.userService.saveQuizResults(userId, answerRecord);
    const categories = this.deriveCategories(data.answers.map(item => item.answer));
    const recommendations = await Promise.all(
      categories.map(category =>
        this.activityService.listActivities({ category, limit: 5 }).then(res => res.items),
      ),
    );
    return {
      categories,
      recommendations: recommendations.flat().slice(0, 6),
    };
  }

  private deriveCategories(answers: string[]) {
    const scoreMap = new Map<string, number>();
    const categoryKeywords: Record<string, string[]> = {
      Adventurous: ['hike', 'thrill', 'escape', 'zipline'],
      Romantic: ['candle', 'romantic', 'sunset', 'wine'],
      Foodie: ['food', 'chef', 'tasting', 'dine'],
      Cultural: ['museum', 'art', 'gallery', 'history'],
      Relaxing: ['spa', 'relax', 'wellness', 'yoga'],
      Social: ['game', 'karaoke', 'group', 'festival'],
    };
    answers.forEach(answer => {
      Object.entries(categoryKeywords).forEach(([category, keywords]) => {
        if (keywords.some(keyword => answer.toLowerCase().includes(keyword))) {
          scoreMap.set(category, (scoreMap.get(category) ?? 0) + 1);
        }
      });
    });
    return [...scoreMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([category]) => category);
  }
}
