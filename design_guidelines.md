# Date Night Ideas App - Design Guidelines

## Design Approach

**Selected Approach:** Material Design System with Airbnb-inspired activity cards and Linear-inspired admin dashboard

**Justification:** This app requires clarity and usability (Material Design) while showcasing date activities in an appealing, browsable format (Airbnb cards). The admin interface needs professional efficiency (Linear).

**Key Principles:**
- Romance meets functionality
- Visual category distinction
- Efficient admin workflows
- Mobile-first browsing experience

---

## Core Design Elements

### Typography

**Font Families:**
- Primary: 'Inter' (Google Fonts) - UI elements, body text
- Accent: 'Playfair Display' (Google Fonts) - Activity titles, romantic headings

**Hierarchy:**
- Hero/Page Titles: Playfair Display, 48px (desktop) / 36px (mobile), font-weight 600
- Section Headers: Inter, 32px (desktop) / 24px (mobile), font-weight 600
- Activity Card Titles: Playfair Display, 24px, font-weight 500
- Body Text: Inter, 16px, font-weight 400
- Category Tags: Inter, 14px, font-weight 500, uppercase
- Admin Labels: Inter, 14px, font-weight 500
- Metadata/Small Text: Inter, 14px, font-weight 400

---

### Layout System

**Spacing Primitives:** Tailwind units of 2, 4, 6, 8, and 12
- Standard padding: p-4 or p-6
- Card spacing: p-6
- Section margins: my-8 or my-12
- Component gaps: gap-4 or gap-6

**Grid System:**
- Activity cards: grid-cols-1 md:grid-cols-2 lg:grid-cols-3
- Admin tables: Single column with responsive horizontal scroll
- Form layouts: max-w-2xl centered
- Container max-width: max-w-7xl

---

## Component Library

### Navigation

**Main Navigation:**
- Fixed top bar with logo left, navigation center, user profile right
- Height: h-16
- Logo: Brand name + heart icon
- Nav items: Home, Browse, Favorites, Admin (if authorized)
- Mobile: Hamburger menu with slide-out drawer

**Category Navigation:**
- Horizontal scrollable pill navigation below main header
- Pills for: All, Adventurous, Romantic, Sweet, Cultural, Foodie, Active, Relaxing
- Active state: filled background with subtle shadow

### Activity Cards

**Card Structure:**
- Aspect ratio 4:3 image at top
- Category badge overlay (top-left corner)
- Title below image
- Location pin icon + city name
- Brief description (2-line truncation)
- Heart icon for favorites (top-right)
- Hover: subtle lift with shadow

**Card Grid:**
- 3 columns desktop, 2 tablet, 1 mobile
- gap-6 between cards
- Infinite scroll or pagination

### Forms

**Authentication Forms:**
- Centered card layout, max-w-md
- Rounded corners with subtle shadow
- Input fields: full-width with floating labels
- Primary CTA button at bottom
- Social login buttons (Replit Auth) with icons
- "Remember me" checkbox
- Password visibility toggle icon

**Admin Forms:**
- Two-column layout for efficiency
- Left: Form fields
- Right: Live preview
- Input groups with clear labels above
- Textarea for descriptions with character count
- Category multi-select dropdown
- Image upload with preview
- Save/Cancel action buttons (sticky footer)

### Search & Filters

**Search Bar:**
- Prominent position below category pills
- Full-width on mobile, max-w-2xl on desktop
- Search icon left, clear icon right
- Placeholder: "Search for romantic dinners, outdoor adventures..."

**Filter Panel:**
- Collapsible sidebar (desktop) or bottom sheet (mobile)
- Checkboxes for categories
- Location dropdown
- Price range slider (if applicable)
- "Apply Filters" button
- Active filter count badge

### Admin Dashboard

**Layout:**
- Sidebar navigation (left): Activities, Categories, Users, Analytics
- Main content area: Table view with actions
- Top bar: Add New Activity button (primary CTA)

**Activity Table:**
- Columns: Thumbnail, Title, Category, Location, Status, Actions
- Row actions: Edit (pencil icon), Delete (trash icon)
- Bulk actions: Select checkbox column
- Pagination at bottom

**Quick Stats Cards:**
- 4-column grid at dashboard top
- Cards showing: Total Activities, Active Users, Favorites This Month, New This Week
- Large number with label below
- Subtle icon watermark

### Detail Page

**Activity Detail:**
- Hero image: Full-width, h-96 (desktop) / h-64 (mobile)
- Title overlaid on image with blurred background pill
- Back button (top-left with blurred background)
- Favorite button (top-right with blurred background)
- Content section: Two-column layout
  - Left: Description, Details (location, duration, price), Category tags
  - Right: Map preview, Related activities
- Reviews section below with star ratings and user comments

---

## Images

**Hero Section:** Not applicable - card-based browsing is primary

**Activity Images:**
- Required for all activity cards
- Aspect ratio: 4:3
- High-quality lifestyle photography
- Examples: Couples at restaurants, outdoor activities, cultural venues, cozy cafes
- Image treatment: Subtle gradient overlay on card hover

**Category Icons:**
- Heroicons for category badges
- Adventurous: Backpack icon
- Romantic: Heart icon
- Sweet: Cake icon
- Cultural: Museum icon
- Foodie: Fork-knife icon
- Active: Running icon
- Relaxing: Sun icon

**Admin Dashboard:**
- Thumbnails in activity table (small, 48x48)
- Placeholder for missing images

---

## Accessibility

- Minimum touch target: 44x44px for all interactive elements
- Focus indicators: 2px outline with offset
- Skip navigation link
- ARIA labels for icon-only buttons
- Form validation with clear error messages below inputs
- Keyboard navigation support throughout

---

## Responsive Breakpoints

- Mobile: < 768px (single column cards, bottom navigation)
- Tablet: 768px - 1024px (2-column cards, compact navigation)
- Desktop: > 1024px (3-column cards, full sidebar)

---

## Special Interactions

**Card Interactions:**
- Hover: Lift (translateY -4px) with shadow increase
- Click: Navigate to detail page with smooth transition
- Favorite toggle: Heart fill animation

**Filter Application:**
- Apply filters: Fade out old results, fade in new with stagger

**Admin Actions:**
- Delete confirmation modal
- Success/error toast notifications (top-right)

---

This design balances romantic appeal with functional efficiency, creating an inviting browsing experience while maintaining professional admin capabilities.