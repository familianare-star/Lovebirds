import { usersInsertSchema } from '@lovebirds/shared';
import { UsersRepository } from '../repositories/usersRepository';

export class UserService {
  constructor(private readonly repository: UsersRepository) {}

  async getOrCreateByEmail(payload: { email: string; name?: string; avatarUrl?: string }) {
    const existing = await this.repository.findByEmail(payload.email);
    if (existing) {
      return existing;
    }
    const data = usersInsertSchema.pick({ email: true, name: true, avatarUrl: true }).parse({
      email: payload.email,
      name: payload.name,
      avatarUrl: payload.avatarUrl,
    });
    return this.repository.create(data);
  }

  async incrementPoints(userId: number, delta: number) {
    const user = await this.repository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }
    return this.repository.update(userId, { points: (user.points ?? 0) + delta });
  }

  async saveQuizResults(userId: number, results: Record<string, unknown>) {
    return this.repository.update(userId, { quizResults: results });
  }
}
