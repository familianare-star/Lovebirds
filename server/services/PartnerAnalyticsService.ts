import { db } from '../db';
import { partnerAnalyticsEvents, purchases, partnerCampaigns, businessEntities, activities, packages } from '@shared/schema';
import { eq, and, gte, lte, desc, sql, count } from 'drizzle-orm';

export class PartnerAnalyticsService {
  async trackEvent(eventData: {
    businessEntityId: string;
    eventType: string;
    eventData?: any;
    userId?: string;
    activityId?: string;
    packageId?: string;
    campaignId?: string;
    revenueAmount?: number;
    metadata?: any;
  }) {
    const [event] = await db.insert(partnerAnalyticsEvents).values(eventData).returning();
    return event;
  }

  async getConversionFunnel(businessEntityId: string, startDate: Date, endDate: Date) {
    const views = await db
      .select({ count: count() })
      .from(partnerAnalyticsEvents)
      .where(
        and(
          eq(partnerAnalyticsEvents.businessEntityId, businessEntityId),
          eq(partnerAnalyticsEvents.eventType, 'page_view'),
          gte(partnerAnalyticsEvents.createdAt, startDate),
          lte(partnerAnalyticsEvents.createdAt, endDate)
        )
      );

    const clicks = await db
      .select({ count: count() })
      .from(partnerAnalyticsEvents)
      .where(
        and(
          eq(partnerAnalyticsEvents.businessEntityId, businessEntityId),
          eq(partnerAnalyticsEvents.eventType, 'activity_view'),
          gte(partnerAnalyticsEvents.createdAt, startDate),
          lte(partnerAnalyticsEvents.createdAt, endDate)
        )
      );

    const purchases_count = await db
      .select({ count: count() })
      .from(partnerAnalyticsEvents)
      .where(
        and(
          eq(partnerAnalyticsEvents.businessEntityId, businessEntityId),
          eq(partnerAnalyticsEvents.eventType, 'purchase'),
          gte(partnerAnalyticsEvents.createdAt, startDate),
          lte(partnerAnalyticsEvents.createdAt, endDate)
        )
      );

    const redemptions = await db
      .select({ count: count() })
      .from(partnerAnalyticsEvents)
      .where(
        and(
          eq(partnerAnalyticsEvents.businessEntityId, businessEntityId),
          eq(partnerAnalyticsEvents.eventType, 'redemption'),
          gte(partnerAnalyticsEvents.createdAt, startDate),
          lte(partnerAnalyticsEvents.createdAt, endDate)
        )
      );

    return {
      views: views[0]?.count || 0,
      clicks: clicks[0]?.count || 0,
      purchases: purchases_count[0]?.count || 0,
      redemptions: redemptions[0]?.count || 0,
      conversionRate: views[0]?.count > 0 
        ? ((purchases_count[0]?.count || 0) / views[0]?.count) * 100 
        : 0,
      redemptionRate: purchases_count[0]?.count > 0
        ? ((redemptions[0]?.count || 0) / purchases_count[0]?.count) * 100
        : 0
    };
  }

  async getTrafficSources(businessEntityId: string, startDate: Date, endDate: Date) {
    const events = await db
      .select({
        source: sql<string>`${partnerAnalyticsEvents.eventData}->>'source'`,
        count: count(),
        revenue: sql<number>`COALESCE(SUM(${partnerAnalyticsEvents.revenueAmount}), 0)`
      })
      .from(partnerAnalyticsEvents)
      .where(
        and(
          eq(partnerAnalyticsEvents.businessEntityId, businessEntityId),
          eq(partnerAnalyticsEvents.eventType, 'page_view'),
          gte(partnerAnalyticsEvents.createdAt, startDate),
          lte(partnerAnalyticsEvents.createdAt, endDate)
        )
      )
      .groupBy(sql`${partnerAnalyticsEvents.eventData}->>'source'`);

    return events.map(e => ({
      source: e.source || 'direct',
      visits: Number(e.count),
      revenue: Number(e.revenue)
    }));
  }

  async getRedemptionPatterns(businessEntityId: string, startDate: Date, endDate: Date) {
    const hourlyData = await db
      .select({
        hour: sql<number>`EXTRACT(HOUR FROM ${partnerAnalyticsEvents.createdAt})`,
        count: count()
      })
      .from(partnerAnalyticsEvents)
      .where(
        and(
          eq(partnerAnalyticsEvents.businessEntityId, businessEntityId),
          eq(partnerAnalyticsEvents.eventType, 'redemption'),
          gte(partnerAnalyticsEvents.createdAt, startDate),
          lte(partnerAnalyticsEvents.createdAt, endDate)
        )
      )
      .groupBy(sql`EXTRACT(HOUR FROM ${partnerAnalyticsEvents.createdAt})`);

    const dayOfWeekData = await db
      .select({
        dayOfWeek: sql<number>`EXTRACT(DOW FROM ${partnerAnalyticsEvents.createdAt})`,
        count: count()
      })
      .from(partnerAnalyticsEvents)
      .where(
        and(
          eq(partnerAnalyticsEvents.businessEntityId, businessEntityId),
          eq(partnerAnalyticsEvents.eventType, 'redemption'),
          gte(partnerAnalyticsEvents.createdAt, startDate),
          lte(partnerAnalyticsEvents.createdAt, endDate)
        )
      )
      .groupBy(sql`EXTRACT(DOW FROM ${partnerAnalyticsEvents.createdAt})`);

    return {
      byHour: hourlyData.map(d => ({
        hour: Number(d.hour),
        count: Number(d.count)
      })),
      byDayOfWeek: dayOfWeekData.map(d => ({
        day: Number(d.dayOfWeek),
        count: Number(d.count)
      }))
    };
  }

  async getBenchmarkData(businessEntityId: string, categoryId?: string) {
    const businessData = await db
      .select({
        totalRevenue: sql<number>`COALESCE(SUM(${partnerAnalyticsEvents.revenueAmount}), 0)`,
        totalEvents: count()
      })
      .from(partnerAnalyticsEvents)
      .where(eq(partnerAnalyticsEvents.businessEntityId, businessEntityId));

    const industryAvg = await db
      .select({
        avgRevenue: sql<number>`AVG(business_stats.revenue_sum)`,
        avgEvents: sql<number>`AVG(business_stats.event_count)`
      })
      .from(
        db.select({
          businessId: partnerAnalyticsEvents.businessEntityId,
          revenue_sum: sql<number>`SUM(${partnerAnalyticsEvents.revenueAmount})`,
          event_count: count()
        })
        .from(partnerAnalyticsEvents)
        .groupBy(partnerAnalyticsEvents.businessEntityId)
        .as('business_stats')
      );

    return {
      yourRevenue: Number(businessData[0]?.totalRevenue || 0),
      yourEvents: Number(businessData[0]?.totalEvents || 0),
      industryAvgRevenue: Number(industryAvg[0]?.avgRevenue || 0),
      industryAvgEvents: Number(industryAvg[0]?.avgEvents || 0),
      percentile: 0 // TODO: Calculate actual percentile ranking
    };
  }

  async getCustomerInsights(businessEntityId: string, startDate: Date, endDate: Date) {
    const customerEvents = await db
      .select({
        userId: partnerAnalyticsEvents.userId,
        eventCount: count(),
        totalSpent: sql<number>`COALESCE(SUM(${partnerAnalyticsEvents.revenueAmount}), 0)`
      })
      .from(partnerAnalyticsEvents)
      .where(
        and(
          eq(partnerAnalyticsEvents.businessEntityId, businessEntityId),
          gte(partnerAnalyticsEvents.createdAt, startDate),
          lte(partnerAnalyticsEvents.createdAt, endDate)
        )
      )
      .groupBy(partnerAnalyticsEvents.userId);

    const newCustomers = customerEvents.filter(c => Number(c.eventCount) === 1).length;
    const returningCustomers = customerEvents.filter(c => Number(c.eventCount) > 1).length;
    const avgSpend = customerEvents.length > 0
      ? customerEvents.reduce((sum, c) => sum + Number(c.totalSpent), 0) / customerEvents.length
      : 0;

    return {
      totalCustomers: customerEvents.length,
      newCustomers,
      returningCustomers,
      repeatRate: customerEvents.length > 0 ? (returningCustomers / customerEvents.length) * 100 : 0,
      avgSpendPerCustomer: avgSpend
    };
  }

  async getRevenueByPeriod(businessEntityId: string, period: 'daily' | 'weekly' | 'monthly', startDate: Date, endDate: Date) {
    let dateFormat: string;
    switch (period) {
      case 'daily':
        dateFormat = 'YYYY-MM-DD';
        break;
      case 'weekly':
        dateFormat = 'IYYY-IW';
        break;
      case 'monthly':
        dateFormat = 'YYYY-MM';
        break;
    }

    const revenueData = await db
      .select({
        period: sql<string>`TO_CHAR(${partnerAnalyticsEvents.createdAt}, ${dateFormat})`,
        revenue: sql<number>`COALESCE(SUM(${partnerAnalyticsEvents.revenueAmount}), 0)`,
        count: count()
      })
      .from(partnerAnalyticsEvents)
      .where(
        and(
          eq(partnerAnalyticsEvents.businessEntityId, businessEntityId),
          eq(partnerAnalyticsEvents.eventType, 'purchase'),
          gte(partnerAnalyticsEvents.createdAt, startDate),
          lte(partnerAnalyticsEvents.createdAt, endDate)
        )
      )
      .groupBy(sql`TO_CHAR(${partnerAnalyticsEvents.createdAt}, ${dateFormat})`)
      .orderBy(sql`TO_CHAR(${partnerAnalyticsEvents.createdAt}, ${dateFormat})`);

    return revenueData.map(d => ({
      period: d.period,
      revenue: Number(d.revenue),
      transactions: Number(d.count)
    }));
  }
}

export const partnerAnalyticsService = new PartnerAnalyticsService();
