import type { UserRole } from '@lovebirds/shared';

declare global {
  namespace Express {
    interface User {
      id: number;
      email: string;
      name?: string | null;
      role: UserRole;
      isPremium: boolean;
    }
  }
}

export {};
