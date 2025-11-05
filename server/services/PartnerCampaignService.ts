import { db } from '../db';
import { partnerCampaigns, type InsertPartnerCampaign } from '@shared/schema';
import { eq, and, gte, lte, desc, sql } from 'drizzle-orm';

export class PartnerCampaignService {
  async createCampaign(data: InsertPartnerCampaign) {
    const [campaign] = await db.insert(partnerCampaigns).values(data).returning();
    return campaign;
  }

  async getCampaignsByBusiness(businessEntityId: string) {
    return await db
      .select()
      .from(partnerCampaigns)
      .where(eq(partnerCampaigns.businessEntityId, businessEntityId))
      .orderBy(desc(partnerCampaigns.createdAt));
  }

  async getCampaignById(id: string) {
    const [campaign] = await db
      .select()
      .from(partnerCampaigns)
      .where(eq(partnerCampaigns.id, id));
    return campaign;
  }

  async updateCampaign(id: string, data: Partial<InsertPartnerCampaign>) {
    const [campaign] = await db
      .update(partnerCampaigns)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(partnerCampaigns.id, id))
      .returning();
    return campaign;
  }

  async deleteCampaign(id: string) {
    await db.delete(partnerCampaigns).where(eq(partnerCampaigns.id, id));
  }

  async getActiveCampaigns(businessEntityId: string) {
    const now = new Date();
    return await db
      .select()
      .from(partnerCampaigns)
      .where(
        and(
          eq(partnerCampaigns.businessEntityId, businessEntityId),
          eq(partnerCampaigns.isActive, true),
          lte(partnerCampaigns.startDate, now),
          gte(partnerCampaigns.endDate, now)
        )
      )
      .orderBy(desc(partnerCampaigns.startDate));
  }

  async incrementRedemption(campaignId: string) {
    const [campaign] = await db
      .update(partnerCampaigns)
      .set({
        currentRedemptions: sql`${partnerCampaigns.currentRedemptions} + 1`
      })
      .where(eq(partnerCampaigns.id, campaignId))
      .returning();
    return campaign;
  }

  async getCampaignPerformance(campaignId: string) {
    const [campaign] = await db
      .select()
      .from(partnerCampaigns)
      .where(eq(partnerCampaigns.id, campaignId));

    if (!campaign) {
      return null;
    }

    const redemptionRate = campaign.maxRedemptions
      ? ((campaign.currentRedemptions || 0) / campaign.maxRedemptions) * 100
      : 0;

    const now = new Date();
    const totalDuration = campaign.endDate.getTime() - campaign.startDate.getTime();
    const elapsed = Math.min(now.getTime() - campaign.startDate.getTime(), totalDuration);
    const timeProgress = (elapsed / totalDuration) * 100;

    return {
      ...campaign,
      redemptionRate,
      timeProgress,
      isExpired: now > campaign.endDate,
      isUpcoming: now < campaign.startDate,
      daysRemaining: Math.ceil((campaign.endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    };
  }
}

export const partnerCampaignService = new PartnerCampaignService();
