// From javascript_log_in_with_replit and javascript_database blueprints
import {
  users,
  categories,
  activities,
  favorites,
  type User,
  type UpsertUser,
  type Category,
  type InsertCategory,
  type Activity,
  type InsertActivity,
  type ActivityWithCategory,
  type Favorite,
  type InsertFavorite,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, like, sql } from "drizzle-orm";

export interface IStorage {
  // User operations (IMPORTANT: mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Category operations
  getCategories(): Promise<Category[]>;
  getCategory(id: string): Promise<Category | undefined>;
  createCategory(category: InsertCategory): Promise<Category>;
  updateCategory(id: string, category: InsertCategory): Promise<Category | undefined>;
  deleteCategory(id: string): Promise<void>;
  
  // Activity operations
  getActivities(filters?: { categoryId?: string; search?: string }): Promise<ActivityWithCategory[]>;
  getActivity(id: string): Promise<ActivityWithCategory | undefined>;
  createActivity(activity: InsertActivity): Promise<Activity>;
  updateActivity(id: string, activity: InsertActivity): Promise<Activity | undefined>;
  deleteActivity(id: string): Promise<void>;
  
  // Favorite operations
  getFavoritesByUserId(userId: string): Promise<Favorite[]>;
  createFavorite(favorite: InsertFavorite): Promise<Favorite>;
  deleteFavorite(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations (IMPORTANT: mandatory for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Category operations
  async getCategories(): Promise<Category[]> {
    return await db.select().from(categories).orderBy(categories.name);
  }

  async getCategory(id: string): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.id, id));
    return category;
  }

  async createCategory(category: InsertCategory): Promise<Category> {
    const [newCategory] = await db.insert(categories).values(category).returning();
    return newCategory;
  }

  async updateCategory(id: string, categoryData: InsertCategory): Promise<Category | undefined> {
    const [updated] = await db
      .update(categories)
      .set(categoryData)
      .where(eq(categories.id, id))
      .returning();
    return updated;
  }

  async deleteCategory(id: string): Promise<void> {
    await db.delete(categories).where(eq(categories.id, id));
  }

  // Activity operations
  async getActivities(filters?: { categoryId?: string; search?: string }): Promise<ActivityWithCategory[]> {
    let query = db
      .select({
        id: activities.id,
        title: activities.title,
        description: activities.description,
        categoryId: activities.categoryId,
        location: activities.location,
        imageUrl: activities.imageUrl,
        createdAt: activities.createdAt,
        updatedAt: activities.updatedAt,
        category: {
          id: categories.id,
          name: categories.name,
          description: categories.description,
          icon: categories.icon,
          createdAt: categories.createdAt,
        },
      })
      .from(activities)
      .innerJoin(categories, eq(activities.categoryId, categories.id));

    const conditions = [];

    if (filters?.categoryId) {
      conditions.push(eq(activities.categoryId, filters.categoryId));
    }

    if (filters?.search) {
      const searchPattern = `%${filters.search}%`;
      conditions.push(
        or(
          like(activities.title, searchPattern),
          like(activities.description, searchPattern),
          like(activities.location, searchPattern)
        )!
      );
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions)!) as any;
    }

    const results = await query.orderBy(activities.createdAt);
    return results as ActivityWithCategory[];
  }

  async getActivity(id: string): Promise<ActivityWithCategory | undefined> {
    const [result] = await db
      .select({
        id: activities.id,
        title: activities.title,
        description: activities.description,
        categoryId: activities.categoryId,
        location: activities.location,
        imageUrl: activities.imageUrl,
        createdAt: activities.createdAt,
        updatedAt: activities.updatedAt,
        category: {
          id: categories.id,
          name: categories.name,
          description: categories.description,
          icon: categories.icon,
          createdAt: categories.createdAt,
        },
      })
      .from(activities)
      .innerJoin(categories, eq(activities.categoryId, categories.id))
      .where(eq(activities.id, id));

    return result as ActivityWithCategory | undefined;
  }

  async createActivity(activity: InsertActivity): Promise<Activity> {
    const [newActivity] = await db.insert(activities).values(activity).returning();
    return newActivity;
  }

  async updateActivity(id: string, activityData: InsertActivity): Promise<Activity | undefined> {
    const [updated] = await db
      .update(activities)
      .set({ ...activityData, updatedAt: new Date() })
      .where(eq(activities.id, id))
      .returning();
    return updated;
  }

  async deleteActivity(id: string): Promise<void> {
    await db.delete(activities).where(eq(activities.id, id));
  }

  // Favorite operations
  async getFavoritesByUserId(userId: string): Promise<Favorite[]> {
    return await db.select().from(favorites).where(eq(favorites.userId, userId));
  }

  async createFavorite(favorite: InsertFavorite): Promise<Favorite> {
    const [newFavorite] = await db.insert(favorites).values(favorite).returning();
    return newFavorite;
  }

  async deleteFavorite(id: string): Promise<void> {
    await db.delete(favorites).where(eq(favorites.id, id));
  }
}

export const storage = new DatabaseStorage();
