import { db } from '../db';
import { partnerMessages, partnerAnnouncements, type InsertPartnerMessage, type InsertPartnerAnnouncement } from '@shared/schema';
import { eq, and, desc, isNull, or, sql, lte, gte } from 'drizzle-orm';

export class PartnerMessagingService {
  async sendMessage(data: InsertPartnerMessage) {
    const [message] = await db.insert(partnerMessages).values(data).returning();
    return message;
  }

  async getMessagesByBusiness(businessEntityId: string) {
    return await db
      .select()
      .from(partnerMessages)
      .where(
        or(
          eq(partnerMessages.businessEntityId, businessEntityId),
          isNull(partnerMessages.businessEntityId) // Broadcast messages
        )
      )
      .orderBy(desc(partnerMessages.createdAt));
  }

  async markAsRead(messageId: string) {
    const [message] = await db
      .update(partnerMessages)
      .set({ isRead: true, readAt: new Date() })
      .where(eq(partnerMessages.id, messageId))
      .returning();
    return message;
  }

  async getUnreadCount(businessEntityId: string) {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(partnerMessages)
      .where(
        and(
          or(
            eq(partnerMessages.businessEntityId, businessEntityId),
            isNull(partnerMessages.businessEntityId)
          ),
          eq(partnerMessages.isRead, false)
        )
      );
    return Number(result[0]?.count || 0);
  }

  async createAnnouncement(data: InsertPartnerAnnouncement) {
    const [announcement] = await db.insert(partnerAnnouncements).values(data).returning();
    return announcement;
  }

  async getActiveAnnouncements(targetTier?: string) {
    const now = new Date();
    return await db
      .select()
      .from(partnerAnnouncements)
      .where(
        and(
          eq(partnerAnnouncements.isActive, true),
          or(
            and(
              isNull(partnerAnnouncements.publishedAt),
              isNull(partnerAnnouncements.expiresAt)
            ),
            and(
              lte(partnerAnnouncements.publishedAt, now),
              or(
                isNull(partnerAnnouncements.expiresAt),
                gte(partnerAnnouncements.expiresAt, now)
              )
            )
          ),
          targetTier 
            ? or(
                isNull(partnerAnnouncements.targetTier),
                eq(partnerAnnouncements.targetTier, targetTier)
              )
            : sql`true`
        )
      )
      .orderBy(desc(partnerAnnouncements.publishedAt));
  }

  async updateAnnouncement(id: string, data: Partial<InsertPartnerAnnouncement>) {
    const [announcement] = await db
      .update(partnerAnnouncements)
      .set(data)
      .where(eq(partnerAnnouncements.id, id))
      .returning();
    return announcement;
  }

  async deleteAnnouncement(id: string) {
    await db.delete(partnerAnnouncements).where(eq(partnerAnnouncements.id, id));
  }
}

export const partnerMessagingService = new PartnerMessagingService();
