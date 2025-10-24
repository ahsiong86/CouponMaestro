// Referenced from javascript_database blueprint
import { 
  couponTemplates, 
  userCoupons, 
  claimAttempts, 
  couponAnalytics,
  customers,
  couponGroups,
  customerTypeDiscounts,
  products,
  type CouponTemplate, 
  type InsertCouponTemplate,
  type UserCoupon,
  type InsertUserCoupon,
  type ClaimAttempt,
  type InsertClaimAttempt,
  type CouponAnalytics,
  type CouponTemplateWithStats,
  type Customer,
  type InsertCustomer,
  type CouponGroup,
  type InsertCouponGroup,
  type CustomerTypeDiscount,
  type InsertCustomerTypeDiscount,
  type Product,
  type InsertProduct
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
  getOverallStats(options?: {
    templateId?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<{
    totalClaimed: number;
    totalUsed: number;
    redemptionRate: number;
    newUserAcquisition: number;
    totalCost: number;
    totalRevenue: number;
    roi: number;
  }>;
  
  // Customers
  getCustomers(customerType?: string): Promise<Customer[]>;
  getCustomer(id: string): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: string, updates: Partial<Customer>): Promise<Customer | undefined>;
  deleteCustomer(id: string): Promise<void>;

  // Coupon Groups
  getCouponGroups(): Promise<CouponGroup[]>;
  getCouponGroup(id: string): Promise<CouponGroup | undefined>;
  createCouponGroup(group: InsertCouponGroup): Promise<CouponGroup>;
  updateCouponGroup(id: string, updates: Partial<CouponGroup>): Promise<CouponGroup | undefined>;
  deleteCouponGroup(id: string): Promise<void>;

  // Batch Operations
  batchActivateTemplates(templateIds: string[]): Promise<void>;
  batchDeactivateTemplates(templateIds: string[]): Promise<void>;
  batchVoidTemplates(templateIds: string[]): Promise<void>;
  batchDeleteTemplates(templateIds: string[]): Promise<void>;
  batchUpdateStock(updates: { templateId: string; stockDelta: number }[]): Promise<void>;
  
  // Customer Type Discounts
  getCustomerTypeDiscounts(): Promise<CustomerTypeDiscount[]>;
  getCustomerTypeDiscount(customerType: string): Promise<CustomerTypeDiscount | undefined>;
  createCustomerTypeDiscount(data: InsertCustomerTypeDiscount): Promise<CustomerTypeDiscount>;
  updateCustomerTypeDiscount(id: string, data: Partial<InsertCustomerTypeDiscount>): Promise<CustomerTypeDiscount>;
  deleteCustomerTypeDiscount(id: string): Promise<void>;
  getDiscountPercentageForCustomer(customerType: string): Promise<number>;
  
  // Products
  getProducts(category?: string): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, updates: Partial<Product>): Promise<Product | undefined>;
  deleteProduct(id: string): Promise<void>;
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
      .values(template as any)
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

  async getOverallStats(options?: {
    templateId?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<{
    totalClaimed: number;
    totalUsed: number;
    redemptionRate: number;
    newUserAcquisition: number;
    totalCost: number;
    totalRevenue: number;
    roi: number;
  }> {
    let allCoupons = await this.getUserCoupons();
    
    // Apply filters
    if (options?.templateId) {
      allCoupons = allCoupons.filter(c => c.templateId === options.templateId);
    }
    if (options?.startDate) {
      allCoupons = allCoupons.filter(c => new Date(c.claimedAt) >= new Date(options.startDate!));
    }
    if (options?.endDate) {
      allCoupons = allCoupons.filter(c => new Date(c.claimedAt) <= new Date(options.endDate!));
    }
    
    const totalClaimed = allCoupons.length;
    const totalUsed = allCoupons.filter(c => c.status === 'used').length;
    const redemptionRate = totalClaimed > 0 ? (totalUsed / totalClaimed) * 100 : 0;
    
    const totalCost = allCoupons
      .filter(c => c.discountApplied)
      .reduce((sum, c) => sum + Number(c.discountApplied || 0), 0);
    
    // New user acquisition: users who have only 1 coupon (simplified)
    const userMap = new Map<string, number>();
    allCoupons.forEach(c => {
      userMap.set(c.userId, (userMap.get(c.userId) || 0) + 1);
    });
    const newUserAcquisition = Array.from(userMap.values()).filter(count => count === 1).length;
    
    // Revenue calculation would require order integration - using mock multiplier
    const totalRevenue = totalCost * 3; // Assume 3x return on coupon cost
    const roi = totalCost > 0 ? totalRevenue / totalCost : 0;
    
    return {
      totalClaimed,
      totalUsed,
      redemptionRate,
      newUserAcquisition,
      totalCost,
      totalRevenue,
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

  // Coupon Groups
  async getCouponGroups(): Promise<CouponGroup[]> {
    return await db.select().from(couponGroups).orderBy(desc(couponGroups.createdAt));
  }

  async getCouponGroup(id: string): Promise<CouponGroup | undefined> {
    const [group] = await db.select().from(couponGroups).where(eq(couponGroups.id, id));
    return group || undefined;
  }

  async createCouponGroup(group: InsertCouponGroup): Promise<CouponGroup> {
    const [created] = await db
      .insert(couponGroups)
      .values(group)
      .returning();
    return created;
  }

  async updateCouponGroup(id: string, updates: Partial<CouponGroup>): Promise<CouponGroup | undefined> {
    const [updated] = await db
      .update(couponGroups)
      .set({ ...updates, updatedAt: sql`CURRENT_TIMESTAMP` })
      .where(eq(couponGroups.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteCouponGroup(id: string): Promise<void> {
    await db.delete(couponGroups).where(eq(couponGroups.id, id));
  }

  // Batch Operations
  async batchActivateTemplates(templateIds: string[]): Promise<void> {
    await db
      .update(couponTemplates)
      .set({ status: 'active', updatedAt: sql`CURRENT_TIMESTAMP` })
      .where(sql`${couponTemplates.id} = ANY(${templateIds})`);
  }

  async batchDeactivateTemplates(templateIds: string[]): Promise<void> {
    await db
      .update(couponTemplates)
      .set({ status: 'inactive', updatedAt: sql`CURRENT_TIMESTAMP` })
      .where(sql`${couponTemplates.id} = ANY(${templateIds})`);
  }

  async batchVoidTemplates(templateIds: string[]): Promise<void> {
    await db
      .update(couponTemplates)
      .set({ status: 'voided', updatedAt: sql`CURRENT_TIMESTAMP` })
      .where(sql`${couponTemplates.id} = ANY(${templateIds})`);
  }

  async batchDeleteTemplates(templateIds: string[]): Promise<void> {
    await db
      .delete(couponTemplates)
      .where(sql`${couponTemplates.id} = ANY(${templateIds})`);
  }

  async batchUpdateStock(updates: { templateId: string; stockDelta: number }[]): Promise<void> {
    for (const update of updates) {
      const template = await this.getTemplate(update.templateId);
      if (template) {
        await db
          .update(couponTemplates)
          .set({ 
            remainingStock: template.remainingStock + update.stockDelta,
            totalStock: template.totalStock + update.stockDelta,
            updatedAt: sql`CURRENT_TIMESTAMP`
          })
          .where(eq(couponTemplates.id, update.templateId));
      }
    }
  }

  // Customer Type Discounts
  async getCustomerTypeDiscounts(): Promise<CustomerTypeDiscount[]> {
    return await db.select().from(customerTypeDiscounts);
  }

  async getCustomerTypeDiscount(customerType: string): Promise<CustomerTypeDiscount | undefined> {
    const [discount] = await db
      .select()
      .from(customerTypeDiscounts)
      .where(eq(customerTypeDiscounts.customerType, customerType));
    return discount || undefined;
  }

  async createCustomerTypeDiscount(data: InsertCustomerTypeDiscount): Promise<CustomerTypeDiscount> {
    const [created] = await db
      .insert(customerTypeDiscounts)
      .values({
        ...data,
        discountPercentage: data.discountPercentage.toString(),
      })
      .returning();
    return created;
  }

  async updateCustomerTypeDiscount(id: string, data: Partial<InsertCustomerTypeDiscount>): Promise<CustomerTypeDiscount> {
    const updateData: any = { ...data, updatedAt: sql`CURRENT_TIMESTAMP` };
    if (data.discountPercentage !== undefined) {
      updateData.discountPercentage = data.discountPercentage.toString();
    }
    const [updated] = await db
      .update(customerTypeDiscounts)
      .set(updateData)
      .where(eq(customerTypeDiscounts.id, id))
      .returning();
    return updated;
  }

  async deleteCustomerTypeDiscount(id: string): Promise<void> {
    await db.delete(customerTypeDiscounts).where(eq(customerTypeDiscounts.id, id));
  }

  async getDiscountPercentageForCustomer(customerType: string): Promise<number> {
    const discount = await this.getCustomerTypeDiscount(customerType);
    
    if (!discount || !discount.isActive) {
      return 0;
    }
    
    return Number(discount.discountPercentage);
  }

  // Products
  async getProducts(category?: string): Promise<Product[]> {
    if (category) {
      return await db.select().from(products).where(eq(products.category, category)).orderBy(desc(products.createdAt));
    }
    return await db.select().from(products).orderBy(desc(products.createdAt));
  }

  async getProduct(id: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product || undefined;
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const productData: any = {
      ...product,
      price: product.price.toString(),
    };
    
    const [created] = await db
      .insert(products)
      .values(productData)
      .returning();
    return created;
  }

  async updateProduct(id: string, updates: Partial<Product>): Promise<Product | undefined> {
    const updateData: any = { ...updates, updatedAt: sql`CURRENT_TIMESTAMP` };
    if (updates.price !== undefined) {
      updateData.price = updates.price.toString();
    }
    
    const [updated] = await db
      .update(products)
      .set(updateData)
      .where(eq(products.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteProduct(id: string): Promise<void> {
    await db.delete(products).where(eq(products.id, id));
  }
}

export const storage = new DatabaseStorage();
