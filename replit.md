# Enterprise E-commerce Coupon Management System

## Overview
A professional, enterprise-grade coupon management system for e-commerce platforms with advanced state machines, risk controls, and comprehensive analytics. Built with React, Express, and PostgreSQL.

## Project Status
**Current Phase**: Next Phase Features Development
**Backend**: Complete ✅
**Frontend**: In Progress ⏳
**Database**: Synced ✅
**Server**: Running on port 5000 ✅

## Core Architecture

### Key Entities
1. **Coupon Template** - The rule set and configuration created by operations
   - Status flow: `inactive` → `active` → (`expired` | `voided`)
   - Contains all discount rules, restrictions, and validity settings
   
2. **User Coupon** - Generated when a user claims a template
   - Status: `unused`, `used`, `expired`
   - Has its own validity period calculated from template rules

3. **Product** - Items that can be sold in the e-commerce system
   - Fields: name, description, SKU, price, category, stock, isActive, imageUrl
   - Full CRUD operations with search and filtering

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
- **Customers**: Customer management with types and addresses
  - Customer types: retail, wholesale, vip, corporate, and custom types
  - Address fields: street, city, state, postalCode, country (all optional)
- **Coupon Groups**: Campaign organization for batch template management
- **Products**: Product catalog with pricing and inventory management

## Features Implemented

### Frontend
- ✅ Responsive sidebar navigation with theme toggle
- ✅ Templates list view with status badges
- ✅ Multi-step coupon creation wizard (5 steps)
- ✅ User coupons management page with search and status filtering
- ✅ Analytics dashboard with REAL data (no mocks)
- ✅ Date range picker for analytics filtering
- ✅ CSV export functionality (analytics, templates, coupons)
- ✅ Customer management with type-based filtering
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
- ✅ Analytics aggregation with REAL statistics (getOverallStats)
- ✅ CSV export endpoints with date range filtering
- ✅ Refund logic with full/partial support
- ✅ Distribution API for external systems
- ✅ Redemption API (optimal discount calculation)
- ✅ Customer management API (CRUD + type filtering)
- ✅ Coupon groups API for campaign management
- ✅ Batch operations API (activate/deactivate/void/delete/update-stock)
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

## Recent Changes (October 2025)
- ✅ **NEW: Coupon Template CRUD - Complete Edit Functionality** - Full update capability for templates
  - Page: Created edit-template.tsx mirroring create-template.tsx structure
  - Route: Added /templates/:id/edit to App.tsx router
  - Navigation: Edit button in templates list navigates to edit page
  - Data Loading: Fetches template via GET /api/templates/:id
  - Form Hydration: useEffect + form.reset() pre-populates all 5 wizard steps
  - Update Flow: PATCH /api/templates/:id preserves code and auto-generated fields
  - Type Safety: Used type assertions for auto-generated fields (code, remainingStock, maxBudget)
  - Testing: E2E playwright tests verify complete CRUD cycle (Create → Read → Update → Delete)
  - Status Transitions: Confirmed Activate/Deactivate/Void operations work correctly
  - Architect Review: Passed with recommendations for future type refinement

- ✅ **NEW: User Coupons Status Filter** - Tab-based filtering for coupon management
  - UI: Added status filter tabs (All, Unused, Used, Expired) with dynamic counts
  - Filtering: Combined status and search filtering for efficient coupon lookup
  - Sample Data: Inserted 15 user coupons with realistic usage scenarios
  - Tested: E2E playwright tests confirm all filter combinations work correctly

- ✅ **NEW: Customer Address Fields** - Complete address management in customer profiles
  - Database: Added street, city, state, postalCode, country fields to customers table (all optional VARCHAR fields)
  - Schema: Updated insertCustomerSchema with max length validation for each address field
  - UI: Enhanced customer creation/edit dialog with dedicated Address section
  - Layout: Two-column grid for City/State and PostalCode/Country for efficient space usage
  - Form: All address fields integrated with react-hook-form validation
  - Scrollable Dialog: Added max-h-[90vh] overflow-y-auto to handle longer forms
  - Tested: E2E playwright tests confirm address data persists correctly in create/edit flows

- ✅ **NEW: Product Management System** - Full CRUD admin interface for product catalog
  - Database: products table with name, SKU, price, category, stock, status
  - API: Complete REST endpoints (GET, POST, PATCH, DELETE) with Zod validation
  - UI: Professional admin page with table view, search, create/edit dialog
  - Features: Image support, stock tracking, active/inactive status, category filtering
  - Navigation: Added to sidebar with Package icon
  - Tested: E2E playwright tests confirm all CRUD operations work correctly

- ✅ **Customer Type Dropdown Integration** - Customer creation now uses dropdown from configured types
  - Customer type field is now a Select dropdown (replaces text input)
  - Dropdown populated from active customer type discounts
  - Shows discount percentage next to each option (e.g., "Premium Customer (12.5% off)")
  - Filters out inactive discounts to prevent confusion
  - Empty state message guides users to Customer Type Discounts page
  
- ✅ **Dynamic Customer Type System** - Users can create custom customer types dynamically
  - Schema updated to accept any string (lowercase alphanumeric with hyphens)
  - Regex validation: `/^[a-z0-9-]+$/` ensures consistency across system
  - Auto-formatting: Input automatically converts to lowercase and replaces invalid chars with hyphens
  - Smart badge formatting: "enterprise-partner" displays as "Enterprise Partner"
  - Customer Type Discounts page uses input field with quick-select buttons
  
- ✅ **Customer Type Discount Management UI** - Full-featured discount configuration page
  - Database table: customer_type_discounts (customerType, discountPercentage, isActive, description)
  - API endpoints: GET/POST/PATCH/DELETE /api/customer-type-discounts
  - Utility function: getDiscountPercentageForCustomer() for easy discount retrieval
  - Pre-configured discounts: Retail (7.5%), Wholesale (15%), VIP (20%), Corporate (25%)
  - Added to sidebar navigation with Percent icon

## Previous Changes (October 2025)
- ✅ Fixed analytics dashboard to use real aggregated data instead of mocks
- ✅ Implemented date range filtering for analytics with Calendar component
- ✅ Added "Clear Date Range" button for better UX in analytics filters
- ✅ Fixed date range filtering to properly pass query parameters to backend API
- ✅ Updated backend getOverallStats() to accept and apply templateId, startDate, endDate filters
- ✅ Added CSV export functionality for analytics, templates, and user coupons
- ✅ Created coupon groups schema for campaign organization
- ✅ Implemented batch operations API (activate, deactivate, void, delete, update stock)
- ✅ Added customer management system with type-based filtering
- ✅ Fixed timestamp validation bug in template creation
- ✅ Fixed customer filtering client-side implementation
- ✅ Fixed totalStock default value override issue
- ✅ End-to-end testing completed for analytics date range filtering

## Next Steps (Next Phase Features)
1. Message center for notifications (stock alerts, expiry reminders)
2. Advanced precision distribution system with CDP integration
3. Cost allocation and settlement system for platform/merchant split
4. ✅ Test complete user journeys with e2e playwright tests
5. Verify rate limiting and security measures
