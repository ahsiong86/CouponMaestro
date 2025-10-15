# Enterprise E-commerce Coupon Management System

## Overview
A professional, enterprise-grade coupon management system for e-commerce platforms with advanced state machines, risk controls, and comprehensive analytics. Built with React, Express, and PostgreSQL.

## Project Status
**Current Phase**: MVP Development - Integration & Testing Phase
**Backend**: Complete ✅
**Frontend**: Complete ✅
**Database**: Synced ✅
**Server**: Running on port 5000 ✅

## Core Architecture

### Two-Entity Model
1. **Coupon Template** - The rule set and configuration created by operations
   - Status flow: `inactive` → `active` → (`expired` | `voided`)
   - Contains all discount rules, restrictions, and validity settings
   
2. **User Coupon** - Generated when a user claims a template
   - Status: `unused`, `used`, `expired`
   - Has its own validity period calculated from template rules

## Database Schema

### Coupon Templates
- **Basic Info**: id, code (auto-generated), displayName
- **Type**: full-reduction, discount, free-shipping, no-threshold
- **Benefit Rules**: thresholdAmount, reductionAmount, discountRate, maxDiscountAmount, faceValue
- **Restrictions**: stackingRule, issuerType (platform/store)
- **Validity**: validityType, fixedStartTime/End, validDays
- **Stock**: totalStock, remainingStock, stockAlertThreshold
- **Budget**: maxBudget (auto-calculated)

### User Coupons
- Links to template via templateId
- User association via userId
- Status tracking (unused/used/expired)
- Validity period (validFrom, validUntil)
- Usage tracking (usedAt, orderId, discountApplied)
- Refund support (isRefunded, refundedAt)

### Supporting Tables
- **Claim Attempts**: Rate limiting (userId, deviceId, ipAddress tracking)
- **Coupon Analytics**: Performance metrics per template

## Features Implemented

### Frontend (Complete)
- ✅ Responsive sidebar navigation with theme toggle
- ✅ Templates list view with status badges
- ✅ Multi-step coupon creation wizard (5 steps)
- ✅ User coupons management page with search
- ✅ Analytics dashboard with metric cards
- ✅ Risk control monitoring page
- ✅ Dark mode support
- ✅ Beautiful status badges and alerts
- ✅ Professional design following enterprise guidelines

### Design System
- Colors: Professional blue primary, success green, warning amber, destructive red
- Typography: Inter for UI, JetBrains Mono for code/IDs
- Spacing: Fibonacci-inspired (1, 2, 3, 4, 6, 8, 12, 16, 20)
- Components: Shadcn UI with custom status badges and metric cards

### Coupon Types & Benefit Calculation
1. **Full-Reduction**: IF(orderAmount >= threshold, reductionAmount, 0)
2. **Discount**: MIN(orderAmount * (1 - rate), maxDiscount)
3. **Free Shipping**: shippingFee (up to faceValue)
4. **No-Threshold**: faceValue

### Usage Restrictions
- Stacking rules: no-stacking, stack-with-flash-sales, stack-with-all
- Issuer identification: platform vs store (for settlement)

### Validity Period Options
1. **Fixed Time**: UTC+8 timezone with start/end dates
2. **Days After Claim**: validUntil = claimTime + (X * 86400 seconds)
3. **Days From Next Day**: Starts next day 00:00:00 for X days

## Implementation Status

### Backend (Complete ✅)
- ✅ API endpoints for template CRUD
- ✅ User coupon claiming with rate limiting (5 per minute per identifier)
- ✅ Benefit calculation engine (all 4 types)
- ✅ State transition logic (inactive → active → expired/voided)
- ✅ Validity period calculations (UTC+8 timezone)
- ✅ Stock alert system with threshold notifications
- ✅ Analytics aggregation with stats
- ✅ Refund logic with full/partial support
- ✅ Distribution API for external systems
- ✅ Redemption API (optimal discount calculation)
- ✅ PostgreSQL database setup with Drizzle

### Integration & Testing (In Progress)
- ✅ Frontend connected to backend APIs
- ✅ Error handling and loading states
- ✅ Form validation with Zod
- ⏳ State machine testing
- ⏳ Rate limiting verification
- ⏳ Analytics accuracy
- ⏳ End-to-end testing

## Technical Stack
- **Frontend**: React, Wouter (routing), TanStack Query, Shadcn UI, Tailwind CSS
- **Backend**: Express.js, Drizzle ORM
- **Database**: PostgreSQL (Neon)
- **Validation**: Zod
- **Date/Time**: date-fns (UTC+8 support)

## User Preferences
- Design: Enterprise dashboard with Stripe-like aesthetics
- Focus: Professional, data-dense, efficient workflows
- Priority: Visual excellence and functional completeness

## Recent Changes
- 2024: Complete database schema definition
- 2024: All frontend components built
- 2024: Theme system and sidebar navigation
- 2024: Multi-step template creation wizard
- 2024: Analytics and risk control dashboards

## Next Steps
1. Implement backend API routes and business logic
2. Set up PostgreSQL with Drizzle migrations
3. Connect frontend to backend with proper error handling
4. Test complete user journeys
5. Verify rate limiting and security measures
