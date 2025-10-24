import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Coupon Template - The rule set and parent object for coupons
export const couponTemplates = pgTable("coupon_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: varchar("code").notNull().unique(), // Auto-generated: MJ20241021001
  displayName: varchar("display_name", { length: 20 }).notNull(),
  
  // Type: full-reduction, discount, free-shipping, no-threshold
  type: varchar("type", { length: 20 }).notNull(),
  
  // Status: inactive, active, expired, voided
  status: varchar("status", { length: 20 }).notNull().default('inactive'),
  
  // Benefit Calculation Fields
  thresholdAmount: decimal("threshold_amount", { precision: 10, scale: 2 }), // For full-reduction
  reductionAmount: decimal("reduction_amount", { precision: 10, scale: 2 }), // For full-reduction
  discountRate: decimal("discount_rate", { precision: 5, scale: 2 }), // For discount (percentage)
  maxDiscountAmount: decimal("max_discount_amount", { precision: 10, scale: 2 }), // For discount
  faceValue: decimal("face_value", { precision: 10, scale: 2 }), // For no-threshold and free-shipping
  
  // Usage Restrictions
  stackingRule: varchar("stacking_rule", { length: 50 }).notNull().default('no-stacking'), // no-stacking, stack-with-flash-sales, stack-with-all
  issuerType: varchar("issuer_type", { length: 20 }).notNull(), // platform, store
  
  // Validity Period Settings
  validityType: varchar("validity_type", { length: 30 }).notNull(), // fixed-time, days-after-claim, days-from-next-day
  fixedStartTime: timestamp("fixed_start_time", { mode: 'string' }), // For fixed-time
  fixedEndTime: timestamp("fixed_end_time", { mode: 'string' }), // For fixed-time
  validDays: integer("valid_days"), // For days-after-claim or days-from-next-day
  
  // Stock Management
  totalStock: integer("total_stock").notNull(),
  remainingStock: integer("remaining_stock").notNull(),
  stockAlertThreshold: integer("stock_alert_threshold").default(10), // Percentage
  stockAlertSent: boolean("stock_alert_sent").default(false),
  
  // Budget Control
  maxBudget: decimal("max_budget", { precision: 12, scale: 2 }), // Auto-calculated
  
  // Timestamps
  createdAt: timestamp("created_at", { mode: 'string' }).notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: timestamp("updated_at", { mode: 'string' }).notNull().default(sql`CURRENT_TIMESTAMP`),
});

// User Coupon - Entity generated when a user claims a coupon
export const userCoupons = pgTable("user_coupons", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  templateId: varchar("template_id").notNull().references(() => couponTemplates.id),
  userId: varchar("user_id").notNull(), // Reference to user system
  
  // Status: unused, used, expired
  status: varchar("status", { length: 20 }).notNull().default('unused'),
  
  // Validity Period
  validFrom: timestamp("valid_from", { mode: 'string' }).notNull(),
  validUntil: timestamp("valid_until", { mode: 'string' }).notNull(),
  
  // Usage Information
  claimedAt: timestamp("claimed_at", { mode: 'string' }).notNull().default(sql`CURRENT_TIMESTAMP`),
  usedAt: timestamp("used_at", { mode: 'string' }),
  orderId: varchar("order_id"), // If used
  discountApplied: decimal("discount_applied", { precision: 10, scale: 2 }), // Actual discount amount
  
  // For refund handling
  isRefunded: boolean("is_refunded").default(false),
  refundedAt: timestamp("refunded_at", { mode: 'string' }),
});

// Claim Attempts - For rate limiting and anti-abuse
export const claimAttempts = pgTable("claim_attempts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id"),
  deviceId: varchar("device_id"),
  ipAddress: varchar("ip_address"),
  templateId: varchar("template_id").references(() => couponTemplates.id),
  attemptedAt: timestamp("attempted_at", { mode: 'string' }).notNull().default(sql`CURRENT_TIMESTAMP`),
  success: boolean("success").notNull(),
});

// Analytics tracking
export const couponAnalytics = pgTable("coupon_analytics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  templateId: varchar("template_id").notNull().references(() => couponTemplates.id),
  date: timestamp("date", { mode: 'string' }).notNull(),
  
  claimCount: integer("claim_count").default(0),
  usageCount: integer("usage_count").default(0),
  newUserCount: integer("new_user_count").default(0), // Users who completed first order with this coupon
  totalDiscount: decimal("total_discount", { precision: 12, scale: 2 }).default('0'),
  totalRevenue: decimal("total_revenue", { precision: 12, scale: 2 }).default('0'), // Payment amount from orders using this coupon
  
  updatedAt: timestamp("updated_at", { mode: 'string' }).notNull().default(sql`CURRENT_TIMESTAMP`),
});

// Customers - For managing customer data and grouping
export const customers = pgTable("customers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 100 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  phone: varchar("phone", { length: 20 }),
  
  // Customer Type: retail, wholesale, vip, corporate
  customerType: varchar("customer_type", { length: 20 }).notNull().default('retail'),
  
  // Address fields
  street: varchar("street", { length: 255 }),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 100 }),
  postalCode: varchar("postal_code", { length: 20 }),
  country: varchar("country", { length: 100 }),
  
  // Additional metadata
  notes: text("notes"),
  
  createdAt: timestamp("created_at", { mode: 'string' }).notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: timestamp("updated_at", { mode: 'string' }).notNull().default(sql`CURRENT_TIMESTAMP`),
});

// Customer Type Discounts - Configuration for discount percentages by customer type
export const customerTypeDiscounts = pgTable("customer_type_discounts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  // Customer Type: retail, wholesale, vip, corporate
  customerType: varchar("customer_type", { length: 20 }).notNull().unique(),
  
  // Discount percentage (e.g., 5.00 for 5%, 10.00 for 10%)
  discountPercentage: decimal("discount_percentage", { precision: 5, scale: 2 }).notNull().default('0'),
  
  // Whether this discount is active
  isActive: boolean("is_active").notNull().default(true),
  
  // Description
  description: text("description"),
  
  createdAt: timestamp("created_at", { mode: 'string' }).notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: timestamp("updated_at", { mode: 'string' }).notNull().default(sql`CURRENT_TIMESTAMP`),
});

// Coupon Groups - For organizing templates into campaigns
export const couponGroups = pgTable("coupon_groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  
  // Campaign metadata
  status: varchar("status", { length: 20 }).notNull().default('active'), // active, inactive, archived
  templateIds: text("template_ids").array().default(sql`'{}'::text[]`), // Array of template IDs
  
  createdAt: timestamp("created_at", { mode: 'string' }).notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: timestamp("updated_at", { mode: 'string' }).notNull().default(sql`CURRENT_TIMESTAMP`),
});

// Relations
export const couponTemplatesRelations = relations(couponTemplates, ({ many }) => ({
  userCoupons: many(userCoupons),
  analytics: many(couponAnalytics),
}));

export const userCouponsRelations = relations(userCoupons, ({ one }) => ({
  template: one(couponTemplates, {
    fields: [userCoupons.templateId],
    references: [couponTemplates.id],
  }),
}));

export const couponAnalyticsRelations = relations(couponAnalytics, ({ one }) => ({
  template: one(couponTemplates, {
    fields: [couponAnalytics.templateId],
    references: [couponTemplates.id],
  }),
}));

// Insert Schemas
export const insertCouponTemplateSchema = createInsertSchema(couponTemplates).omit({
  id: true,
  code: true,
  remainingStock: true,
  stockAlertSent: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  displayName: z.string().min(1).max(20),
  type: z.enum(['full-reduction', 'discount', 'free-shipping', 'no-threshold']),
  status: z.enum(['inactive', 'active', 'expired', 'voided']).default('inactive'),
  stackingRule: z.enum(['no-stacking', 'stack-with-flash-sales', 'stack-with-all']).default('no-stacking'),
  issuerType: z.enum(['platform', 'store']),
  validityType: z.enum(['fixed-time', 'days-after-claim', 'days-from-next-day']),
  totalStock: z.number().int().positive(),
  stockAlertThreshold: z.number().int().min(0).max(100).default(10),
  // Transform empty strings to null for timestamp fields
  fixedStartTime: z.string().optional().nullable().transform(val => val === '' ? null : val),
  fixedEndTime: z.string().optional().nullable().transform(val => val === '' ? null : val),
});

export const insertUserCouponSchema = createInsertSchema(userCoupons).omit({
  id: true,
  claimedAt: true,
  usedAt: true,
  isRefunded: true,
  refundedAt: true,
});

export const insertClaimAttemptSchema = createInsertSchema(claimAttempts).omit({
  id: true,
  attemptedAt: true,
});

export const insertCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  name: z.string().min(1).max(100),
  email: z.string().email().max(255),
  phone: z.string().max(20).optional(),
  customerType: z.string().min(1).max(20).regex(/^[a-z0-9-]+$/, 'Customer type must be lowercase alphanumeric with hyphens only').default('retail'),
  street: z.string().max(255).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  postalCode: z.string().max(20).optional(),
  country: z.string().max(100).optional(),
  notes: z.string().optional(),
});

export const insertCustomerTypeDiscountSchema = createInsertSchema(customerTypeDiscounts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  customerType: z.string().min(1).max(20).regex(/^[a-z0-9-]+$/, 'Customer type must be lowercase alphanumeric with hyphens only'),
  discountPercentage: z.number().min(0).max(100),
  isActive: z.boolean().default(true),
});

export const insertCouponGroupSchema = createInsertSchema(couponGroups).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  status: z.enum(['active', 'inactive', 'archived']).default('active'),
  templateIds: z.array(z.string()).default([]),
});

// Products - Items that can be sold in the e-commerce system
export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 200 }).notNull(),
  description: text("description"),
  sku: varchar("sku", { length: 100 }).unique(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  category: varchar("category", { length: 100 }),
  stock: integer("stock").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  imageUrl: varchar("image_url", { length: 500 }),
  
  createdAt: timestamp("created_at", { mode: 'string' }).notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: timestamp("updated_at", { mode: 'string' }).notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  name: z.string().min(1).max(200),
  description: z.string().optional(),
  sku: z.string().max(100).optional(),
  price: z.number().min(0),
  category: z.string().max(100).optional(),
  stock: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  imageUrl: z.string().max(500).optional(),
});

// Types
export type CouponTemplate = typeof couponTemplates.$inferSelect;
export type InsertCouponTemplate = z.infer<typeof insertCouponTemplateSchema>;
export type UserCoupon = typeof userCoupons.$inferSelect;
export type InsertUserCoupon = z.infer<typeof insertUserCouponSchema>;
export type ClaimAttempt = typeof claimAttempts.$inferSelect;
export type InsertClaimAttempt = z.infer<typeof insertClaimAttemptSchema>;
export type CouponAnalytics = typeof couponAnalytics.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type CustomerTypeDiscount = typeof customerTypeDiscounts.$inferSelect;
export type InsertCustomerTypeDiscount = z.infer<typeof insertCustomerTypeDiscountSchema>;
export type CouponGroup = typeof couponGroups.$inferSelect;
export type InsertCouponGroup = z.infer<typeof insertCouponGroupSchema>;
export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;

// Helper type for API responses
export type CouponTemplateWithStats = CouponTemplate & {
  claimedCount: number;
  usedCount: number;
  redemptionRate: number;
  totalCost: number;
  roi: number;
};
