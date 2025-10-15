# Design Guidelines: Enterprise E-commerce Coupon System

## Design Approach: Modern Enterprise Dashboard System

**Selected Approach**: Design System - Inspired by Stripe Dashboard + Linear's clarity with Ant Design principles for data-heavy enterprise applications.

**Rationale**: This is a utility-focused, information-dense enterprise tool requiring efficiency, clarity, and trust. The design prioritizes data visibility, workflow efficiency, and professional aesthetics over marketing appeal.

**Core Principles**:
- Clarity over decoration
- Efficient data density without overwhelming
- Clear hierarchy between admin and user-facing interfaces
- Trust through professional polish

---

## Color Palette

### Admin Dashboard (Primary Interface)
- **Primary Brand**: 220 75% 56% (Professional blue - trust, reliability)
- **Accent Success**: 142 71% 45% (Green - for active states, confirmations)
- **Accent Warning**: 38 92% 50% (Amber - for stock alerts, budget warnings)
- **Accent Danger**: 0 84% 60% (Red - for voided, expired states)
- **Neutral Base Dark**: 220 13% 18% (Dashboard backgrounds, dark mode)
- **Neutral Base Light**: 0 0% 98% (Clean white backgrounds, light mode)
- **Surface Elevated**: 220 13% 23% (Cards, elevated surfaces in dark mode)
- **Text Primary Dark**: 220 9% 86% (Main text, dark mode)
- **Text Secondary Dark**: 220 9% 60% (Secondary text, dark mode)

### User-Facing Components
- **Coupon Highlight**: 262 83% 58% (Purple - excitement, value)
- **Savings Green**: 142 76% 36% (Deeper green - money saved)

---

## Typography

**Font Stack**: 
- Primary: 'Inter', system-ui, -apple-system, sans-serif (Modern, excellent readability)
- Monospace: 'JetBrains Mono', 'Fira Code', monospace (For coupon codes, technical data)

**Scale & Usage**:
- Display (Page Titles): text-4xl font-bold (Dashboard headers, main sections)
- Heading 1 (Section Titles): text-2xl font-semibold (Module headers)
- Heading 2 (Card Titles): text-lg font-semibold (Card headers, table titles)
- Body Large: text-base (Forms, primary content)
- Body Regular: text-sm (Table data, descriptions)
- Caption: text-xs (Timestamps, metadata, helper text)
- Code/Technical: font-mono text-sm (Coupon codes, IDs)

---

## Layout System

**Spacing Primitives**: Tailwind units of 1, 2, 3, 4, 6, 8, 12, 16, 20 (Fibonacci-inspired for natural rhythm)

**Grid Architecture**:
- Dashboard Layout: Sidebar (w-64) + Main Content (flex-1)
- Content Container: max-w-7xl mx-auto px-6
- Card Spacing: gap-6 for card grids
- Form Spacing: space-y-6 for form groups
- Table Padding: px-6 py-4 for cells

**Responsive Breakpoints**:
- Mobile: Base (stack everything)
- Tablet: md: (2-column forms, compact tables)
- Desktop: lg: (Full dashboard, multi-column layouts)

---

## Component Library

### Admin Dashboard Components

**Navigation Sidebar**:
- Dark background with subtle border-r
- Active state: Highlighted with primary color accent-l
- Icons: Heroicons (outline for inactive, solid for active)
- Typography: text-sm font-medium
- Includes: Coupon Templates, User Coupons, Analytics, Risk Control, Settings

**Data Tables (Core Component)**:
- Clean borders, alternating row backgrounds (hover:bg-surface-elevated)
- Sticky headers with subtle shadow
- Status badges: Pill-shaped, color-coded (Active: green, Inactive: gray, Expired: amber, Voided: red)
- Action column: Right-aligned icon buttons
- Pagination: Bottom-aligned, shows "X-Y of Z results"
- Bulk actions toolbar: Fixed top when items selected

**Coupon Creation Form**:
- Multi-step wizard with progress indicator
- Grouped sections with clear borders and spacing
- Input groups: Label (text-sm font-medium) + Input + Helper text (text-xs text-muted)
- Stacking rules: Radio button cards with descriptions
- Budget calculator: Real-time display with warning thresholds
- Validation: Inline errors with red accent, success with green checkmark

**State Machine Visualizer**:
- Horizontal flow diagram using connected cards
- Current state: Highlighted with primary color
- Transitions: Arrows with labels
- Interactive: Click state to see details panel

**Analytics Dashboard**:
- Card-based metrics (4-column grid on desktop)
- Large numbers (text-3xl font-bold) + percentage change indicators
- Charts: Use Chart.js with clean, minimal styling
- Date range picker: Top-right corner
- Metrics cards include: Redemption Rate, New User Acquisition, Cost & ROI

### User-Facing Components

**Coupon Card (User Wallet)**:
- Prominent discount value (text-4xl font-bold)
- Gradient background (subtle, brand colors)
- Dashed border for "ticket" aesthetic
- Clear validity period with countdown
- "Use Now" CTA button (prominent, primary color)
- Stacking badge if applicable

**Cart Coupon Selector**:
- Dropdown or modal with available coupons
- Real-time discount calculation preview
- Visual indication of optimal combination
- "Savings" highlight in green with amount

**Coupon Claim Modal**:
- Centered modal with coupon visual preview
- Success animation (simple checkmark fade-in)
- Clear next steps: "View in wallet" or "Use now"

### Status & Alert Components

**Status Badges**:
- Pill shape: px-3 py-1 rounded-full
- Active: bg-green-500/10 text-green-600 dark:text-green-400
- Inactive: bg-gray-500/10 text-gray-600
- Expired: bg-amber-500/10 text-amber-600
- Voided: bg-red-500/10 text-red-600
- Used: bg-blue-500/10 text-blue-600

**Alert Banners**:
- Stock alert: Amber background with warning icon
- Budget warning: Red background with calculator icon
- Success notifications: Green with checkmark
- Position: Top of content area or inline in forms

**Risk Control Indicators**:
- Rate limit gauge: Visual meter showing usage vs. limit
- Budget tracker: Progress bar with current/max values
- Anomaly detection: Red warning cards with details

---

## Interaction & Microanimations

**Use Sparingly - Focus on Feedback**:
- Button states: Subtle scale on hover (scale-[0.98]), loading spinner
- Table row hover: Smooth background transition (transition-colors duration-150)
- Modal entry: Fade in + slight scale (opacity + scale-95 to scale-100)
- Success states: Single checkmark animation (no elaborate sequences)
- State transitions: Smooth color changes for status badges

**No Animations For**:
- Data table sorting/filtering
- Form validation feedback
- Navigation

---

## Data Visualization

**Chart Styling**:
- Minimal gridlines (light gray, 0.1 opacity)
- Bold data lines/bars with brand colors
- Tooltips: Dark background with white text, rounded corners
- Legends: Top-right, clean typography

**Metric Cards**:
- Large primary number (font-bold text-3xl)
- Trend indicator: Arrow icon + percentage (green up, red down)
- Sparkline chart: Subtle gray with primary color highlight
- Card elevation: subtle shadow on hover

---

## Forms & Input Design

**Input Fields**:
- Border: 1px solid border-color, rounded-md
- Focus: Ring-2 ring-primary (clear focus state)
- Labels: Above input, text-sm font-medium
- Helper text: Below input, text-xs text-muted
- Error state: Red border, red text helper

**Special Inputs**:
- Date/Time: Calendar picker with timezone indicator (UTC+8)
- Percentage: Number input with "%" suffix
- Currency: Input with currency symbol prefix
- Code generation: Read-only with copy button

**Toggle/Switch Components**:
- Stacking rules: Card-based radio buttons with visual previews
- Platform vs Store: Clear toggle switch with icons

---

## Images & Visual Elements

**No Hero Images Required** - This is an enterprise dashboard, not marketing.

**Icons**: Heroicons throughout for consistency
- Navigation: 20x20px outline icons
- Actions: 16x16px solid icons
- Status: 12x12px indicators

**Illustrations**: Simple, minimal line art for empty states only
- Empty coupon list: Simple ticket illustration with "No coupons yet" text
- No data: Clean chart outline with "No data available"

---

## Accessibility & Dark Mode

**Dark Mode Implementation**:
- Consistent throughout: All forms, tables, modals
- Background: 220 13% 18%
- Elevated surfaces: 220 13% 23%
- Text: High contrast (86% lightness for primary)
- Borders: Subtle, 20% lighter than background

**Accessibility**:
- ARIA labels on all interactive elements
- Keyboard navigation: Visible focus states (ring-2)
- Color contrast: WCAG AA minimum (4.5:1 for text)
- Screen reader announcements for state changes

---

This design system creates a professional, efficient, and trustworthy interface that balances data density with visual clarity, ensuring both operations personnel and end-users have optimal experiences.