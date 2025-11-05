import { db } from '../db';
import { partnerMilestones, partnerGoals, type InsertPartnerMilestone, type InsertPartnerGoal } from '@shared/schema';
import { eq, and, desc, gte, lte } from 'drizzle-orm';

export class PartnerMilestoneService {
  async createMilestone(data: InsertPartnerMilestone) {
    const [milestone] = await db.insert(partnerMilestones).values(data).returning();
    return milestone;
  }

  async getMilestonesByBusiness(businessEntityId: string) {
    return await db
      .select()
      .from(partnerMilestones)
      .where(eq(partnerMilestones.businessEntityId, businessEntityId))
      .orderBy(desc(partnerMilestones.createdAt));
  }

  async updateMilestoneProgress(id: string, currentValue: number) {
    const [milestone] = await db
      .select()
      .from(partnerMilestones)
      .where(eq(partnerMilestones.id, id));

    if (!milestone) {
      return null;
    }

    const isAchieved = milestone.targetValue 
      ? currentValue >= milestone.targetValue 
      : false;

    const [updated] = await db
      .update(partnerMilestones)
      .set({
        currentValue,
        isAchieved,
        achievedAt: isAchieved && !milestone.isAchieved ? new Date() : milestone.achievedAt
      })
      .where(eq(partnerMilestones.id, id))
      .returning();

    return updated;
  }

  async getAchievedMilestones(businessEntityId: string) {
    return await db
      .select()
      .from(partnerMilestones)
      .where(
        and(
          eq(partnerMilestones.businessEntityId, businessEntityId),
          eq(partnerMilestones.isAchieved, true)
        )
      )
      .orderBy(desc(partnerMilestones.achievedAt));
  }

  async createGoal(data: InsertPartnerGoal) {
    const [goal] = await db.insert(partnerGoals).values(data).returning();
    return goal;
  }

  async getGoalsByBusiness(businessEntityId: string) {
    return await db
      .select()
      .from(partnerGoals)
      .where(eq(partnerGoals.businessEntityId, businessEntityId))
      .orderBy(desc(partnerGoals.startDate));
  }

  async updateGoalProgress(id: string, currentValue: number) {
    const [goal] = await db
      .select()
      .from(partnerGoals)
      .where(eq(partnerGoals.id, id));

    if (!goal) {
      return null;
    }

    const isAchieved = currentValue >= goal.targetValue;

    const [updated] = await db
      .update(partnerGoals)
      .set({
        currentValue,
        isAchieved,
        achievedAt: isAchieved && !goal.isAchieved ? new Date() : goal.achievedAt,
        updatedAt: new Date()
      })
      .where(eq(partnerGoals.id, id))
      .returning();

    return updated;
  }

  async getActiveGoals(businessEntityId: string) {
    const now = new Date();
    return await db
      .select()
      .from(partnerGoals)
      .where(
        and(
          eq(partnerGoals.businessEntityId, businessEntityId),
          eq(partnerGoals.isActive, true),
          lte(partnerGoals.startDate, now),
          gte(partnerGoals.endDate, now)
        )
      )
      .orderBy(desc(partnerGoals.startDate));
  }

  async initializeDefaultMilestones(businessEntityId: string) {
    const defaultMilestones = [
      {
        businessEntityId,
        type: 'first_sale',
        title: 'First Sale!',
        description: 'Complete your first transaction',
        targetValue: 1,
        currentValue: 0,
        rewardType: 'badge',
        rewardValue: 'First Sale Badge'
      },
      {
        businessEntityId,
        type: 'revenue_100',
        title: '$100 in Revenue',
        description: 'Earn your first $100',
        targetValue: 10000, // $100 in cents
        currentValue: 0,
        rewardType: 'credit',
        rewardValue: '$10 platform credit'
      },
      {
        businessEntityId,
        type: 'revenue_1000',
        title: '$1,000 in Revenue',
        description: 'Reach $1,000 in total revenue',
        targetValue: 100000, // $1000 in cents
        currentValue: 0,
        rewardType: 'tier_upgrade',
        rewardValue: '1 month free tier upgrade'
      },
      {
        businessEntityId,
        type: '100_redemptions',
        title: '100 Redemptions',
        description: 'Achieve 100 total redemptions',
        targetValue: 100,
        currentValue: 0,
        rewardType: 'feature_unlock',
        rewardValue: 'Advanced analytics access'
      }
    ];

    return await db.insert(partnerMilestones).values(defaultMilestones).returning();
  }
}

export const partnerMilestoneService = new PartnerMilestoneService();
