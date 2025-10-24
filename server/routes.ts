import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertCouponTemplateSchema, 
  insertUserCouponSchema, 
  insertClaimAttemptSchema,
  insertCustomerTypeDiscountSchema,
  insertProductSchema
} from "@shared/schema";
import { z } from "zod";
import { fromZodError } from "zod-validation-error";

// Helper function to generate coupon code
function generateCouponCode(type: string): string {
  const typeCode = {
    'full-reduction': 'MJ',
    'discount': 'ZK',
    'free-shipping': 'YF',
    'no-threshold': 'WM',
  }[type] || 'CPN';
  
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const sequence = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  
  return `${typeCode}${date}${sequence}`;
}

// Calculate validity period based on template settings
function calculateValidityPeriod(template: any, claimTime: Date): { validFrom: string; validUntil: string } {
  const utcPlus8Offset = 8 * 60 * 60 * 1000; // UTC+8 offset in milliseconds
  
  if (template.validityType === 'fixed-time') {
    return {
      validFrom: template.fixedStartTime,
      validUntil: template.fixedEndTime,
    };
  } else if (template.validityType === 'days-after-claim') {
    const validFrom = claimTime;
    const validUntil = new Date(claimTime.getTime() + template.validDays * 24 * 60 * 60 * 1000);
    return {
      validFrom: validFrom.toISOString(),
      validUntil: validUntil.toISOString(),
    };
  } else if (template.validityType === 'days-from-next-day') {
    // Start from next day 00:00:00 UTC+8
    const nextDay = new Date(claimTime.getTime() + utcPlus8Offset);
    nextDay.setUTCHours(0, 0, 0, 0);
    const validFrom = new Date(nextDay.getTime() - utcPlus8Offset);
    
    // End after X-1 days at 23:59:59 UTC+8
    const validUntil = new Date(validFrom.getTime() + (template.validDays - 1) * 24 * 60 * 60 * 1000 + 23 * 60 * 60 * 1000 + 59 * 60 * 1000 + 59 * 1000);
    
    return {
      validFrom: validFrom.toISOString(),
      validUntil: validUntil.toISOString(),
    };
  }
  
  throw new Error('Invalid validity type');
}

// Benefit calculation engine
function calculateDiscount(template: any, orderAmount: number, shippingFee: number = 0): number {
  switch (template.type) {
    case 'full-reduction':
      return Number(orderAmount) >= Number(template.thresholdAmount || 0) 
        ? Number(template.reductionAmount || 0) 
        : 0;
    
    case 'discount':
      const discountAmount = Number(orderAmount) * (Number(template.discountRate || 0) / 100);
      return template.maxDiscountAmount 
        ? Math.min(discountAmount, Number(template.maxDiscountAmount)) 
        : discountAmount;
    
    case 'free-shipping':
      return Math.min(shippingFee, Number(template.faceValue || 0));
    
    case 'no-threshold':
      return Number(template.faceValue || 0);
    
    default:
      return 0;
  }
}

// Rate limiting check
async function checkRateLimit(userId: string, deviceId: string, ipAddress: string): Promise<boolean> {
  const limit = 5;
  const windowMinutes = 1;
  
  const [userAttempts, deviceAttempts, ipAttempts] = await Promise.all([
    storage.getRecentClaimAttempts(userId, 'userId', windowMinutes),
    storage.getRecentClaimAttempts(deviceId, 'deviceId', windowMinutes),
    storage.getRecentClaimAttempts(ipAddress, 'ipAddress', windowMinutes),
  ]);
  
  return userAttempts.length < limit && deviceAttempts.length < limit && ipAttempts.length < limit;
}

export async function registerRoutes(app: Express): Promise<Server> {
  
  // ============ COUPON TEMPLATES ============
  
  // Get all templates
  app.get('/api/templates', async (req: Request, res: Response) => {
    try {
      const templates = await storage.getTemplates();
      res.json(templates);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Get single template
  app.get('/api/templates/:id', async (req: Request, res: Response) => {
    try {
      const template = await storage.getTemplate(req.params.id);
      if (!template) {
        return res.status(404).json({ error: 'Template not found' });
      }
      res.json(template);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Create template
  app.post('/api/templates', async (req: Request, res: Response) => {
    try {
      const validation = insertCouponTemplateSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: fromZodError(validation.error).message });
      }
      
      const data = validation.data;
      
      // Generate unique code
      const code = generateCouponCode(data.type);
      
      // Calculate max budget
      const maxBudget = data.totalStock * (
        data.type === 'full-reduction' ? Number(data.reductionAmount || 0) :
        data.type === 'discount' ? Number(data.maxDiscountAmount || 0) :
        Number(data.faceValue || 0)
      );
      
      const template = await storage.createTemplate({
        ...data,
        code,
        remainingStock: data.totalStock,
        maxBudget: maxBudget.toString(),
      } as any);
      
      res.status(201).json(template);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Update template
  app.patch('/api/templates/:id', async (req: Request, res: Response) => {
    try {
      const template = await storage.updateTemplate(req.params.id, req.body);
      if (!template) {
        return res.status(404).json({ error: 'Template not found' });
      }
      res.json(template);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Delete template
  app.delete('/api/templates/:id', async (req: Request, res: Response) => {
    try {
      await storage.deleteTemplate(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // State transitions
  app.post('/api/templates/:id/activate', async (req: Request, res: Response) => {
    try {
      const template = await storage.getTemplate(req.params.id);
      if (!template) {
        return res.status(404).json({ error: 'Template not found' });
      }
      if (template.status !== 'inactive') {
        return res.status(400).json({ error: 'Can only activate inactive templates' });
      }
      
      const updated = await storage.updateTemplate(req.params.id, { status: 'active' });
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  app.post('/api/templates/:id/deactivate', async (req: Request, res: Response) => {
    try {
      const template = await storage.getTemplate(req.params.id);
      if (!template) {
        return res.status(404).json({ error: 'Template not found' });
      }
      if (template.status !== 'active') {
        return res.status(400).json({ error: 'Can only deactivate active templates' });
      }
      
      const updated = await storage.updateTemplate(req.params.id, { status: 'inactive' });
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  app.post('/api/templates/:id/void', async (req: Request, res: Response) => {
    try {
      const template = await storage.getTemplate(req.params.id);
      if (!template) {
        return res.status(404).json({ error: 'Template not found' });
      }
      
      const updated = await storage.updateTemplate(req.params.id, { status: 'voided' });
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // ============ USER COUPONS ============
  
  // Get all user coupons
  app.get('/api/user-coupons', async (req: Request, res: Response) => {
    try {
      const coupons = await storage.getUserCoupons();
      res.json(coupons);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Get user's coupons
  app.get('/api/users/:userId/coupons', async (req: Request, res: Response) => {
    try {
      const coupons = await storage.getUserCouponsByUser(req.params.userId);
      res.json(coupons);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Claim coupon (with rate limiting)
  app.post('/api/coupons/claim', async (req: Request, res: Response) => {
    try {
      const { templateId, userId, deviceId, ipAddress } = req.body;
      
      if (!templateId || !userId || !deviceId || !ipAddress) {
        return res.status(400).json({ error: 'Missing required fields' });
      }
      
      // Check rate limiting
      const allowed = await checkRateLimit(userId, deviceId, ipAddress);
      if (!allowed) {
        await storage.createClaimAttempt({
          userId,
          deviceId,
          ipAddress,
          templateId,
          success: false,
        });
        return res.status(429).json({ error: 'Rate limit exceeded. Maximum 5 claims per minute.' });
      }
      
      // Get template
      const template = await storage.getTemplate(templateId);
      if (!template) {
        await storage.createClaimAttempt({
          userId,
          deviceId,
          ipAddress,
          templateId,
          success: false,
        });
        return res.status(404).json({ error: 'Template not found' });
      }
      
      // Check template status
      if (template.status !== 'active') {
        await storage.createClaimAttempt({
          userId,
          deviceId,
          ipAddress,
          templateId,
          success: false,
        });
        return res.status(400).json({ error: 'Template is not active' });
      }
      
      // Check stock
      if (template.remainingStock <= 0) {
        await storage.createClaimAttempt({
          userId,
          deviceId,
          ipAddress,
          templateId,
          success: false,
        });
        return res.status(400).json({ error: 'Out of stock' });
      }
      
      // Calculate validity period
      const claimTime = new Date();
      const { validFrom, validUntil } = calculateValidityPeriod(template, claimTime);
      
      // Create user coupon
      const userCoupon = await storage.createUserCoupon({
        templateId,
        userId,
        status: 'unused',
        validFrom,
        validUntil,
      });
      
      // Update template stock
      await storage.updateTemplate(templateId, {
        remainingStock: template.remainingStock - 1,
      });
      
      // Check stock alert
      const stockPercentage = ((template.remainingStock - 1) / template.totalStock) * 100;
      if (stockPercentage <= (template.stockAlertThreshold || 10) && !template.stockAlertSent) {
        await storage.updateTemplate(templateId, {
          stockAlertSent: true,
        });
        // In production, this would trigger a notification
        console.log(`STOCK ALERT: Template ${template.code} is below threshold`);
      }
      
      // Record successful claim
      await storage.createClaimAttempt({
        userId,
        deviceId,
        ipAddress,
        templateId,
        success: true,
      });
      
      res.status(201).json(userCoupon);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Use coupon (redemption)
  app.post('/api/coupons/:id/use', async (req: Request, res: Response) => {
    try {
      const { orderId, orderAmount, shippingFee } = req.body;
      
      const coupon = await storage.getUserCoupon(req.params.id);
      if (!coupon) {
        return res.status(404).json({ error: 'Coupon not found' });
      }
      
      if (coupon.status !== 'unused') {
        return res.status(400).json({ error: 'Coupon already used or expired' });
      }
      
      // Check validity
      const now = new Date();
      if (now < new Date(coupon.validFrom) || now > new Date(coupon.validUntil)) {
        await storage.updateUserCoupon(req.params.id, { status: 'expired' });
        return res.status(400).json({ error: 'Coupon expired' });
      }
      
      // Get template for discount calculation
      const template = await storage.getTemplate(coupon.templateId);
      if (!template) {
        return res.status(404).json({ error: 'Template not found' });
      }
      
      // Calculate discount
      const discountAmount = calculateDiscount(template, orderAmount, shippingFee);
      
      // Update coupon
      const updated = await storage.updateUserCoupon(req.params.id, {
        status: 'used',
        usedAt: now.toISOString(),
        orderId,
        discountApplied: discountAmount.toString(),
      });
      
      res.json({ coupon: updated, discountAmount });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Refund coupon
  app.post('/api/coupons/:id/refund', async (req: Request, res: Response) => {
    try {
      const { isFullRefund, refundedItems, totalRefundAmount } = req.body;
      
      const coupon = await storage.getUserCoupon(req.params.id);
      if (!coupon) {
        return res.status(404).json({ error: 'Coupon not found' });
      }
      
      if (coupon.status !== 'used') {
        return res.status(400).json({ error: 'Can only refund used coupons' });
      }
      
      const template = await storage.getTemplate(coupon.templateId);
      if (!template) {
        return res.status(404).json({ error: 'Template not found' });
      }
      
      const now = new Date();
      const originalValidUntil = new Date(coupon.validUntil);
      
      if (isFullRefund) {
        // Full refund - restore coupon with original validity
        if (now > originalValidUntil) {
          // Expired - mark as expired and restore stock
          await storage.updateUserCoupon(req.params.id, {
            status: 'expired',
            isRefunded: true,
            refundedAt: now.toISOString(),
          });
          await storage.updateTemplate(template.id, {
            remainingStock: template.remainingStock + 1,
          });
        } else {
          // Still valid - restore to unused and restore stock
          await storage.updateUserCoupon(req.params.id, {
            status: 'unused',
            usedAt: null,
            orderId: null,
            discountApplied: null,
            isRefunded: true,
            refundedAt: now.toISOString(),
          });
          await storage.updateTemplate(template.id, {
            remainingStock: template.remainingStock + 1,
          });
        }
      } else {
        // Partial refund - proportional allocation
        // Calculate if refund includes items with coupon allocation
        const originalDiscountAmount = Number(coupon.discountApplied || 0);
        
        if (refundedItems && Array.isArray(refundedItems)) {
          // Each item has { sku, originalPrice, quantity }
          const totalOriginalOrderAmount = refundedItems.reduce(
            (sum: number, item: any) => sum + (Number(item.originalPrice) * Number(item.quantity)),
            0
          );
          
          // Calculate proportional discount on refunded items
          const proportionalDiscount = totalRefundAmount > 0 
            ? (totalRefundAmount / totalOriginalOrderAmount) * originalDiscountAmount
            : 0;
          
          // If refund includes significant portion of discount, restore coupon
          if (proportionalDiscount >= originalDiscountAmount * 0.8) {
            if (now > originalValidUntil) {
              await storage.updateUserCoupon(req.params.id, {
                status: 'expired',
                isRefunded: true,
                refundedAt: now.toISOString(),
              });
            } else {
              await storage.updateUserCoupon(req.params.id, {
                status: 'unused',
                usedAt: null,
                orderId: null,
                discountApplied: null,
                isRefunded: true,
                refundedAt: now.toISOString(),
              });
            }
            // Restore stock
            await storage.updateTemplate(template.id, {
              remainingStock: template.remainingStock + 1,
            });
          } else {
            // Partial refund doesn't restore coupon, just mark as refunded
            await storage.updateUserCoupon(req.params.id, {
              isRefunded: true,
              refundedAt: now.toISOString(),
            });
          }
        } else {
          // No item details provided, mark as refunded
          await storage.updateUserCoupon(req.params.id, {
            isRefunded: true,
            refundedAt: now.toISOString(),
          });
        }
      }
      
      const updated = await storage.getUserCoupon(req.params.id);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // ============ ANALYTICS ============
  
  app.get('/api/analytics', async (req: Request, res: Response) => {
    try {
      const templateId = req.query.templateId as string | undefined;
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;
      
      const stats = await storage.getOverallStats({
        templateId,
        startDate,
        endDate,
      });
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // ============ DISTRIBUTION API (for external systems) ============
  
  app.post('/api/distribution/issue', async (req: Request, res: Response) => {
    try {
      const { templateId, userIds } = req.body;
      
      if (!templateId || !Array.isArray(userIds)) {
        return res.status(400).json({ error: 'Invalid request' });
      }
      
      const template = await storage.getTemplate(templateId);
      if (!template || template.status !== 'active') {
        return res.status(400).json({ error: 'Template not available' });
      }
      
      if (template.remainingStock < userIds.length) {
        return res.status(400).json({ error: 'Insufficient stock' });
      }
      
      const claimTime = new Date();
      const { validFrom, validUntil } = calculateValidityPeriod(template, claimTime);
      
      const coupons = await Promise.all(
        userIds.map(userId =>
          storage.createUserCoupon({
            templateId,
            userId,
            status: 'unused',
            validFrom,
            validUntil,
          })
        )
      );
      
      await storage.updateTemplate(templateId, {
        remainingStock: template.remainingStock - userIds.length,
      });
      
      res.status(201).json({ coupons, count: coupons.length });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // ============ REDEMPTION API (optimal discount calculation) ============
  
  app.post('/api/redemption/calculate', async (req: Request, res: Response) => {
    try {
      const { userId, orderAmount, shippingFee, availableCouponIds } = req.body;
      
      if (!userId || !orderAmount || !Array.isArray(availableCouponIds)) {
        return res.status(400).json({ error: 'Invalid request' });
      }
      
      // Get all available coupons
      const coupons = await Promise.all(
        availableCouponIds.map(id => storage.getUserCoupon(id))
      );
      
      const validCoupons = coupons.filter(c => 
        c && c.userId === userId && c.status === 'unused' &&
        new Date() >= new Date(c.validFrom) && new Date() <= new Date(c.validUntil)
      );
      
      // Calculate discount for each coupon
      const calculations = await Promise.all(
        validCoupons.map(async (coupon) => {
          if (!coupon) return null;
          const template = await storage.getTemplate(coupon.templateId);
          if (!template) return null;
          
          const discount = calculateDiscount(template, orderAmount, shippingFee || 0);
          return {
            couponId: coupon.id,
            templateId: template.id,
            discountAmount: discount,
            stackingRule: template.stackingRule,
          };
        })
      );
      
      const validCalculations = calculations.filter(c => c !== null);
      
      // Find optimal combination (simplified - just returns best single coupon)
      const bestCoupon = validCalculations.reduce((best, current) => {
        if (!best || (current && current.discountAmount > best.discountAmount)) {
          return current;
        }
        return best;
      }, validCalculations[0]);
      
      res.json({
        optimalCoupon: bestCoupon,
        allOptions: validCalculations,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // ============ CUSTOMERS ============
  
  // Get all customers (with optional type filter)
  app.get('/api/customers', async (req: Request, res: Response) => {
    try {
      const customerType = req.query.type as string | undefined;
      const customers = await storage.getCustomers(customerType);
      res.json(customers);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Get single customer
  app.get('/api/customers/:id', async (req: Request, res: Response) => {
    try {
      const customer = await storage.getCustomer(req.params.id);
      if (!customer) {
        return res.status(404).json({ error: 'Customer not found' });
      }
      res.json(customer);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Create customer
  app.post('/api/customers', async (req: Request, res: Response) => {
    try {
      const customer = await storage.createCustomer(req.body);
      res.status(201).json(customer);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Update customer
  app.patch('/api/customers/:id', async (req: Request, res: Response) => {
    try {
      const customer = await storage.updateCustomer(req.params.id, req.body);
      if (!customer) {
        return res.status(404).json({ error: 'Customer not found' });
      }
      res.json(customer);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Delete customer
  app.delete('/api/customers/:id', async (req: Request, res: Response) => {
    try {
      await storage.deleteCustomer(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // ============ COUPON GROUPS ============

  app.get('/api/groups', async (req: Request, res: Response) => {
    try {
      const groups = await storage.getCouponGroups();
      res.json(groups);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/groups/:id', async (req: Request, res: Response) => {
    try {
      const group = await storage.getCouponGroup(req.params.id);
      if (!group) {
        return res.status(404).json({ error: 'Group not found' });
      }
      res.json(group);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/groups', async (req: Request, res: Response) => {
    try {
      const group = await storage.createCouponGroup(req.body);
      res.status(201).json(group);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.patch('/api/groups/:id', async (req: Request, res: Response) => {
    try {
      const group = await storage.updateCouponGroup(req.params.id, req.body);
      if (!group) {
        return res.status(404).json({ error: 'Group not found' });
      }
      res.json(group);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete('/api/groups/:id', async (req: Request, res: Response) => {
    try {
      await storage.deleteCouponGroup(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ============ CUSTOMER TYPE DISCOUNTS ============
  
  app.get('/api/customer-type-discounts', async (req: Request, res: Response) => {
    try {
      const discounts = await storage.getCustomerTypeDiscounts();
      res.json(discounts);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  app.get('/api/customer-type-discounts/:customerType', async (req: Request, res: Response) => {
    try {
      const { customerType } = req.params;
      const discount = await storage.getCustomerTypeDiscount(customerType);
      
      if (!discount) {
        return res.status(404).json({ error: 'Customer type discount not found' });
      }
      
      res.json(discount);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  app.get('/api/customer-type-discounts/:customerType/percentage', async (req: Request, res: Response) => {
    try {
      const { customerType } = req.params;
      const percentage = await storage.getDiscountPercentageForCustomer(customerType);
      res.json({ customerType, discountPercentage: percentage });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  app.post('/api/customer-type-discounts', async (req: Request, res: Response) => {
    try {
      const validation = insertCustomerTypeDiscountSchema.safeParse(req.body);
      
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.message });
      }
      
      const discount = await storage.createCustomerTypeDiscount(validation.data);
      res.status(201).json(discount);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  app.patch('/api/customer-type-discounts/:id', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const discount = await storage.updateCustomerTypeDiscount(id, req.body);
      res.json(discount);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  app.delete('/api/customer-type-discounts/:id', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      await storage.deleteCustomerTypeDiscount(id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // ============ BATCH OPERATIONS ============

  app.post('/api/batch/activate', async (req: Request, res: Response) => {
    try {
      const { templateIds } = req.body;
      if (!Array.isArray(templateIds)) {
        return res.status(400).json({ error: 'templateIds must be an array' });
      }
      await storage.batchActivateTemplates(templateIds);
      res.json({ success: true, count: templateIds.length });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/batch/deactivate', async (req: Request, res: Response) => {
    try {
      const { templateIds } = req.body;
      if (!Array.isArray(templateIds)) {
        return res.status(400).json({ error: 'templateIds must be an array' });
      }
      await storage.batchDeactivateTemplates(templateIds);
      res.json({ success: true, count: templateIds.length });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/batch/void', async (req: Request, res: Response) => {
    try {
      const { templateIds } = req.body;
      if (!Array.isArray(templateIds)) {
        return res.status(400).json({ error: 'templateIds must be an array' });
      }
      await storage.batchVoidTemplates(templateIds);
      res.json({ success: true, count: templateIds.length });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/batch/delete', async (req: Request, res: Response) => {
    try {
      const { templateIds } = req.body;
      if (!Array.isArray(templateIds)) {
        return res.status(400).json({ error: 'templateIds must be an array' });
      }
      await storage.batchDeleteTemplates(templateIds);
      res.json({ success: true, count: templateIds.length });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/batch/update-stock', async (req: Request, res: Response) => {
    try {
      const { updates } = req.body;
      if (!Array.isArray(updates)) {
        return res.status(400).json({ error: 'updates must be an array' });
      }
      await storage.batchUpdateStock(updates);
      res.json({ success: true, count: updates.length });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ============ RISK CONTROL ============
  
  app.get('/api/risk-control', async (req: Request, res: Response) => {
    try {
      // Mock data - in production would aggregate real monitoring data
      res.json({
        rateLimitStatus: [],
        alerts: [],
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ============ EXPORT ENDPOINTS ============

  // Helper function to convert data to CSV
  function arrayToCSV(data: any[], headers: string[]): string {
    const headerRow = headers.join(',');
    const rows = data.map(row => 
      headers.map(header => {
        const value = row[header];
        if (value === null || value === undefined) return '';
        const stringValue = String(value);
        if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
          return `"${stringValue.replace(/"/g, '""')}"`;
        }
        return stringValue;
      }).join(',')
    );
    return [headerRow, ...rows].join('\n');
  }

  app.get('/api/export/analytics', async (req: Request, res: Response) => {
    try {
      const templateId = req.query.templateId as string | undefined;
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;

      let coupons = await storage.getUserCoupons();
      
      // Filter by date range if provided
      if (startDate) {
        coupons = coupons.filter(c => new Date(c.claimedAt) >= new Date(startDate));
      }
      if (endDate) {
        coupons = coupons.filter(c => new Date(c.claimedAt) <= new Date(endDate));
      }
      
      // Filter by template if provided
      if (templateId) {
        coupons = coupons.filter(c => c.templateId === templateId);
      }

      const exportData = coupons.map(c => ({
        id: c.id,
        templateId: c.templateId,
        userId: c.userId,
        status: c.status,
        validFrom: c.validFrom,
        validUntil: c.validUntil,
        claimedAt: c.claimedAt,
        usedAt: c.usedAt || '',
        orderId: c.orderId || '',
        discountApplied: c.discountApplied || 0,
        isRefunded: c.isRefunded ? 'Yes' : 'No',
      }));

      const csv = arrayToCSV(exportData, [
        'id', 'templateId', 'userId', 'status', 'validFrom', 'validUntil',
        'claimedAt', 'usedAt', 'orderId', 'discountApplied', 'isRefunded'
      ]);

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=analytics.csv');
      res.send(csv);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/export/templates', async (req: Request, res: Response) => {
    try {
      const templates = await storage.getTemplates();
      
      const exportData = templates.map(t => ({
        id: t.id,
        code: t.code,
        displayName: t.displayName,
        type: t.type,
        status: t.status,
        stackingRule: t.stackingRule,
        issuerType: t.issuerType,
        validityType: t.validityType,
        totalStock: t.totalStock,
        remainingStock: t.remainingStock,
        stockAlertThreshold: t.stockAlertThreshold,
        createdAt: t.createdAt,
      }));

      const csv = arrayToCSV(exportData, [
        'id', 'code', 'displayName', 'type', 'status', 'stackingRule',
        'issuerType', 'validityType', 'totalStock', 'remainingStock',
        'stockAlertThreshold', 'createdAt'
      ]);

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=templates.csv');
      res.send(csv);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/export/coupons', async (req: Request, res: Response) => {
    try {
      const coupons = await storage.getUserCoupons();
      
      const exportData = coupons.map(c => ({
        id: c.id,
        templateId: c.templateId,
        userId: c.userId,
        status: c.status,
        validFrom: c.validFrom,
        validUntil: c.validUntil,
        claimedAt: c.claimedAt,
        usedAt: c.usedAt || '',
        orderId: c.orderId || '',
        discountApplied: c.discountApplied || 0,
        isRefunded: c.isRefunded ? 'Yes' : 'No',
        refundedAt: c.refundedAt || '',
      }));

      const csv = arrayToCSV(exportData, [
        'id', 'templateId', 'userId', 'status', 'validFrom', 'validUntil',
        'claimedAt', 'usedAt', 'orderId', 'discountApplied', 'isRefunded', 'refundedAt'
      ]);

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=user-coupons.csv');
      res.send(csv);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Products Routes
  app.get('/api/products', async (req: Request, res: Response) => {
    try {
      const category = req.query.category as string | undefined;
      const products = await storage.getProducts(category);
      res.json(products);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/products/:id', async (req: Request, res: Response) => {
    try {
      const product = await storage.getProduct(req.params.id);
      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }
      res.json(product);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/products', async (req: Request, res: Response) => {
    try {
      const validated = insertProductSchema.parse(req.body);
      const product = await storage.createProduct(validated);
      res.status(201).json(product);
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });

  app.patch('/api/products/:id', async (req: Request, res: Response) => {
    try {
      const validated = insertProductSchema.partial().parse(req.body);
      // Convert price from number to string for database storage
      const updates = {
        ...validated,
        price: validated.price !== undefined ? validated.price.toString() : undefined,
      };
      const product = await storage.updateProduct(req.params.id, updates);
      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }
      res.json(product);
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });

  app.delete('/api/products/:id', async (req: Request, res: Response) => {
    try {
      await storage.deleteProduct(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  const httpServer = createServer(app);
  return httpServer;
}
