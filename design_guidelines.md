# EQ Skills Micro-Practice App - Design Guidelines

## Design Approach
**System-Based Approach** using Linear's clean productivity aesthetics combined with Notion's flexible content organization and Duolingo-inspired gamification elements. This app requires clarity, consistency, and motivation-driving design patterns.

**Key Principles:**
- Clarity over decoration: Information hierarchy that makes progress immediately visible
- Motivation through visual feedback: Celebrate small wins with progress indicators
- Dual-context design: Professional admin interface, encouraging user interface

---

## Typography

**Font Stack:**
- Primary: Inter (CDN: Google Fonts)
- Accent/Display: DM Sans for headers and callouts

**Hierarchy:**
- Page Headers: text-3xl font-bold (admin), text-4xl font-bold (user dashboards)
- Section Headers: text-xl font-semibold
- Card Titles: text-lg font-medium
- Body Text: text-base font-normal
- Captions/Meta: text-sm text-gray-600

---

## Layout System

**Spacing Primitives:** Tailwind units of 2, 4, 6, 8, 12, 16
- Component padding: p-4 to p-6
- Card spacing: gap-4 to gap-6
- Section margins: mb-8 to mb-12
- Page padding: px-6 py-8

**Grid Structure:**
- Admin tables: Full-width responsive tables
- User skill cards: grid-cols-1 md:grid-cols-2 lg:grid-cols-3
- Dashboard metrics: grid-cols-2 lg:grid-cols-4
- Container max-width: max-w-7xl mx-auto

---

## Component Library

### Navigation
**Admin Sidebar:**
- Fixed left sidebar (w-64) with hierarchical menu
- Icons from Heroicons (CDN)
- Active state indicators with subtle background
- Collapsible on mobile

**User Header:**
- Top navigation bar with profile dropdown
- Streak counter prominently displayed (flame icon + number)
- Quick access to daily practices

### Dashboard Components

**Progress Cards:**
- Skill cards showing circular progress indicators (0-100%)
- Current streak display with trophy/star iconography
- "Practice Now" CTA buttons
- Recent activity timeline

**Gamification Elements:**
- XP/Points counter with level badge
- Achievement badges grid (locked/unlocked states)
- Daily streak calendar with checkmarks
- Leaderboard table (optional weekly view)

### Data Tables (Admin)
- Sortable columns with arrow indicators
- Row actions (edit, delete) on hover
- Pagination controls at bottom
- Search/filter bar at top
- Bulk action checkboxes

### Forms
**User Registration/Login:**
- Centered card layout (max-w-md)
- Email/password inputs with validation states
- "Forgot Password" link beneath password field
- Social auth buttons (if applicable)

**Admin CRUD Forms:**
- Two-column layout for field groups
- Clear field labels above inputs
- Helper text below fields
- Action buttons: primary right-aligned, cancel left

**Skill Selection Interface:**
- Multi-select cards with checkbox overlay
- Visual skill icons (brain, heart, muscle, etc.)
- Brief description under each skill
- "Recommended for you" badge on suggested skills

### Micro-Practice Cards
- Title with skill category badge
- Estimated time indicator (e.g., "2 min")
- Difficulty level (beginner/intermediate/advanced)
- "Start Practice" button
- Completion checkmark when done

### Overlays
**Modal Patterns:**
- Practice completion celebration (confetti animation if framework allows)
- Skill details overlay with scrollable content
- Confirmation dialogs for deletions
- Settings panels

---

## Page-Specific Layouts

### User Dashboard (Landing After Login)
- Hero section (h-48) with personalized greeting and daily goal
- 4-column stats row: Total XP, Current Streak, Skills Active, Practices Completed
- "Today's Practices" section (3-column card grid)
- Progress overview chart
- Recent achievements horizontal scroll

### Admin Dashboard
- Key metrics in 4-column grid at top
- Charts row: User growth, Practice completion rates
- Recent activity feed and quick actions

### Skill Management (Admin)
- Table view with skill name, category, active practices count, status
- Add Skill button (top right)
- Inline edit capabilities

### User Profile/Progress
- Left column: Profile info and statistics
- Right column: Detailed skill progress with expandable practice lists
- Achievement showcase section

---

## Icons & Assets
**Icon Library:** Heroicons via CDN (outline for navigation, solid for emphasis)

**Images:**
- User dashboard hero: Abstract gradient background (no photo needed)
- Empty states: Simple illustrations (use placeholder comments for custom illustrations)
- Skill category icons: Use icon library, not custom graphics
- Achievement badges: Icon combinations from Heroicons

---

## Animations
**Minimal, purposeful only:**
- Progress bar fills on data update
- Checkmark animation on practice completion
- Subtle fade-in for new content
- Page transitions: none (instant navigation preferred)

**Avoid:** Scroll animations, parallax, complex transitions

---

## Accessibility
- All interactive elements have focus states (ring-2 ring-offset-2)
- Form inputs include aria-labels
- Sufficient contrast ratios throughout
- Keyboard navigation for all actions

---

This design creates a motivating, clean experience that respects user time while providing comprehensive admin control. The system emphasizes clarity in data presentation and celebration of user progress.