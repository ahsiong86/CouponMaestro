// Referenced from javascript_database blueprint
import { 
  couponTemplates, 
  userCoupons, 
  claimAttempts, 
  couponAnalytics,
  customers,
  type CouponTemplate, 
  type InsertCouponTemplate,
  type UserCoupon,
  type InsertUserCoupon,
  type ClaimAttempt,
  type InsertClaimAttempt,
  type CouponAnalytics,
  type CouponTemplateWithStats,
  type Customer,
  type InsertCustomer
} from "@shared/schema";
import { db } from "./db";
import { eq, and, gte, desc, sql } from "drizzle-orm";

export interface IStorage {
  // Coupon Templates
  getTemplates(): Promise<CouponTemplate[]>;
  getTemplate(id: string): Promise<CouponTemplate | undefined>;
  getTemplateByCode(code: string): Promise<CouponTemplate | undefined>;
  createTemplate(template: InsertCouponTemplate): Promise<CouponTemplate>;
  updateTemplate(id: string, updates: Partial<CouponTemplate>): Promise<CouponTemplate | undefined>;
  deleteTemplate(id: string): Promise<void>;
  
  // User Coupons
  getUserCoupons(): Promise<UserCoupon[]>;
  getUserCoupon(id: string): Promise<UserCoupon | undefined>;
  getUserCouponsByUser(userId: string): Promise<UserCoupon[]>;
  getUserCouponsByTemplate(templateId: string): Promise<UserCoupon[]>;
  createUserCoupon(coupon: InsertUserCoupon): Promise<UserCoupon>;
  updateUserCoupon(id: string, updates: Partial<UserCoupon>): Promise<UserCoupon | undefined>;
  
  // Claim Attempts (for rate limiting)
  getRecentClaimAttempts(identifier: string, identifierType: 'userId' | 'deviceId' | 'ipAddress', sinceMinutes: number): Promise<ClaimAttempt[]>;
  createClaimAttempt(attempt: InsertClaimAttempt): Promise<ClaimAttempt>;
  
  // Analytics
  getAnalytics(templateId?: string): Promise<CouponAnalytics[]>;
  getTemplateWithStats(templateId: string): Promise<CouponTemplateWithStats | undefined>;
  
  // Customers
  getCustomers(customerType?: string): Promise<Customer[]>;
  getCustomer(id: string): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: string, updates: Partial<Customer>): Promise<Customer | undefined>;
  deleteCustomer(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // Coupon Templates
  async getTemplates(): Promise<CouponTemplate[]> {
    return await db.select().from(couponTemplates).orderBy(desc(couponTemplates.createdAt));
  }

  async getTemplate(id: string): Promise<CouponTemplate | undefined> {
    const [template] = await db.select().from(couponTemplates).where(eq(couponTemplates.id, id));
    return template || undefined;
  }

  async getTemplateByCode(code: string): Promise<CouponTemplate | undefined> {
    const [template] = await db.select().from(couponTemplates).where(eq(couponTemplates.code, code));
    return template || undefined;
  }

  async createTemplate(template: InsertCouponTemplate): Promise<CouponTemplate> {
    const [created] = await db
      .insert(couponTemplates)
      .values(template)
      .returning();
    return created;
  }

  async updateTemplate(id: string, updates: Partial<CouponTemplate>): Promise<CouponTemplate | undefined> {
    const [updated] = await db
      .update(couponTemplates)
      .set({ ...updates, updatedAt: sql`CURRENT_TIMESTAMP` })
      .where(eq(couponTemplates.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteTemplate(id: string): Promise<void> {
    await db.delete(couponTemplates).where(eq(couponTemplates.id, id));
  }

  // User Coupons
  async getUserCoupons(): Promise<UserCoupon[]> {
    return await db.select().from(userCoupons).orderBy(desc(userCoupons.claimedAt));
  }

  async getUserCoupon(id: string): Promise<UserCoupon | undefined> {
    const [coupon] = await db.select().from(userCoupons).where(eq(userCoupons.id, id));
    return coupon || undefined;
  }

  async getUserCouponsByUser(userId: string): Promise<UserCoupon[]> {
    return await db.select().from(userCoupons).where(eq(userCoupons.userId, userId));
  }

  async getUserCouponsByTemplate(templateId: string): Promise<UserCoupon[]> {
    return await db.select().from(userCoupons).where(eq(userCoupons.templateId, templateId));
  }

  async createUserCoupon(coupon: InsertUserCoupon): Promise<UserCoupon> {
    const [created] = await db
      .insert(userCoupons)
      .values(coupon)
      .returning();
    return created;
  }

  async updateUserCoupon(id: string, updates: Partial<UserCoupon>): Promise<UserCoupon | undefined> {
    const [updated] = await db
      .update(userCoupons)
      .set(updates)
      .where(eq(userCoupons.id, id))
      .returning();
    return updated || undefined;
  }

  // Claim Attempts
  async getRecentClaimAttempts(
    identifier: string, 
    identifierType: 'userId' | 'deviceId' | 'ipAddress', 
    sinceMinutes: number
  ): Promise<ClaimAttempt[]> {
    const sinceTime = new Date(Date.now() - sinceMinutes * 60 * 1000).toISOString();
    
    let condition;
    if (identifierType === 'userId') {
      condition = and(
        eq(claimAttempts.userId, identifier),
        gte(claimAttempts.attemptedAt, sinceTime)
      );
    } else if (identifierType === 'deviceId') {
      condition = and(
        eq(claimAttempts.deviceId, identifier),
        gte(claimAttempts.attemptedAt, sinceTime)
      );
    } else {
      condition = and(
        eq(claimAttempts.ipAddress, identifier),
        gte(claimAttempts.attemptedAt, sinceTime)
      );
    }

    return await db.select().from(claimAttempts).where(condition);
  }

  async createClaimAttempt(attempt: InsertClaimAttempt): Promise<ClaimAttempt> {
    const [created] = await db
      .insert(claimAttempts)
      .values(attempt)
      .returning();
    return created;
  }

  // Analytics
  async getAnalytics(templateId?: string): Promise<CouponAnalytics[]> {
    if (templateId) {
      return await db.select().from(couponAnalytics).where(eq(couponAnalytics.templateId, templateId));
    }
    return await db.select().from(couponAnalytics);
  }

  async getTemplateWithStats(templateId: string): Promise<CouponTemplateWithStats | undefined> {
    const template = await this.getTemplate(templateId);
    if (!template) return undefined;

    const coupons = await this.getUserCouponsByTemplate(templateId);
    const claimedCount = coupons.length;
    const usedCount = coupons.filter(c => c.status === 'used').length;
    const redemptionRate = claimedCount > 0 ? (usedCount / claimedCount) * 100 : 0;
    
    const totalCost = coupons
      .filter(c => c.discountApplied)
      .reduce((sum, c) => sum + Number(c.discountApplied || 0), 0);
    
    // ROI calculation would require order data - using mock for now
    const roi = 0;

    return {
      ...template,
      claimedCount,
      usedCount,
      redemptionRate,
      totalCost,
      roi,
    };
  }

  // Customers
  async getCustomers(customerType?: string): Promise<Customer[]> {
    if (customerType) {
      return await db.select().from(customers).where(eq(customers.customerType, customerType)).orderBy(desc(customers.createdAt));
    }
    return await db.select().from(customers).orderBy(desc(customers.createdAt));
  }

  async getCustomer(id: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.id, id));
    return customer || undefined;
  }

  async createCustomer(customer: InsertCustomer): Promise<Customer> {
    const [created] = await db
      .insert(customers)
      .values(customer)
      .returning();
    return created;
  }

  async updateCustomer(id: string, updates: Partial<Customer>): Promise<Customer | undefined> {
    const [updated] = await db
      .update(customers)
      .set({ ...updates, updatedAt: sql`CURRENT_TIMESTAMP` })
      .where(eq(customers.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteCustomer(id: string): Promise<void> {
    await db.delete(customers).where(eq(customers.id, id));
  }
}

export const storage = new DatabaseStorage();
