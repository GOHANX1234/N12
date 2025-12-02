# XZOD MOD Design Guidelines

## Design Approach

**System-Based with Heavy Customization**: Leveraging Shadcn UI components with extensive customization for the purple/black theme and mobile-first experience. Drawing inspiration from modern admin dashboards like Linear and Vercel's dark modes, while maintaining the XZOD MOD brand identity.

**Critical Constraint**: This application is **exclusively mobile-optimized**. Every design decision prioritizes mobile screens (320px-428px width). No desktop considerations.

## Core Design Principles

1. **Mobile-First Hierarchy**: Single-column layouts, thumb-friendly touch targets (minimum 44px height)
2. **Dark Aesthetics**: Purple/black theme creates a premium, focused experience for key management operations
3. **Utility Over Decoration**: Clear information architecture, minimal animations, maximum clarity
4. **Professional Admin Interface**: Dashboard-style layouts with data density appropriate for mobile screens

## Typography System

**Font Family**: 
- Primary: Inter or DM Sans via Google Fonts CDN
- Monospace: JetBrains Mono for keys, tokens, and API code snippets

**Type Scale**:
- Hero/Page Titles: text-2xl font-bold (24px)
- Section Headers: text-xl font-semibold (20px)
- Card Titles: text-lg font-medium (18px)
- Body Text: text-base (16px) - default for forms and content
- Labels/Metadata: text-sm (14px)
- Captions/Timestamps: text-xs (12px)

**Line Heights**: Use Tailwind defaults (leading-tight for headings, leading-normal for body)

## Layout System

**Spacing Primitives**: Use Tailwind units of **2, 4, 6, and 8** consistently
- Component padding: p-4 or p-6
- Section spacing: space-y-6 or space-y-8
- Card gaps: gap-4
- Input spacing: space-y-2

**Container Strategy**:
- Full-width mobile: px-4 (consistent edge padding)
- Max width: No max-width constraints (full mobile screen usage)
- Safe areas: pb-6 for bottom navigation clearance

**Grid Systems**:
- Single column default for forms and content
- Two-column grid for stat cards: `grid grid-cols-2 gap-4`
- Never exceed 2 columns on mobile

## Component Library

### Navigation & Authentication

**Login Pages**:
- Centered card design (max-w-sm mx-auto)
- Purple-accented input fields with focus states
- Large touch-friendly buttons (h-12)
- Bottom navigation links for page switching (Admin Login / Reseller Login / Register)
- Logo placement at top of card
- Error messages below form fields in red accent

**Bottom Navigation Bar** (Admin & Reseller Panels):
- Fixed bottom position with backdrop blur
- 4-5 icon-based navigation items
- Active state indication with purple accent
- Icon + label format
- h-16 minimum for touch targets

### Dashboard Components

**Overview Cards**:
- Stat cards in 2-column grid
- Large numbers (text-3xl font-bold)
- Label below number (text-sm)
- Purple accent border on active/primary metrics
- min-h-24 for consistent card heights

**Data Tables/Lists**:
- Card-based list items (not traditional tables on mobile)
- Each item as a rounded card with p-4
- Swipe actions for delete/edit (optional implementation)
- Search bar at top with icon (h-10)
- Expandable rows for detailed information

### Forms & Inputs

**Form Structure**:
- Vertical stacking with space-y-4
- Labels above inputs (font-medium text-sm)
- Full-width inputs (w-full)
- Input height: h-11 for comfortable touch
- Shadcn UI form components with purple accent states

**Dropdowns**:
- Native-feeling mobile select with Shadcn Select component
- Game selection: Large touch-friendly options
- Device limit: Clear 1/2 options with descriptions
- Expiry duration: Grouped by time period (Days/Months)

**Bulk Generation**:
- Number input with +/- stepper buttons
- Range indicator showing "1-100 keys"
- Custom key input: Monospace font, clear placeholder

**Button Hierarchy**:
- Primary: h-11, w-full, purple background
- Secondary: h-11, w-full, outlined variant
- Destructive: h-11, w-full, red accent
- Icon buttons: h-10 w-10 for compact actions

### Key Management Interface

**Key Cards**:
- Rounded cards with p-4
- Key text in monospace font, truncated with copy icon
- Metadata grid: Game badge, device count, expiry date
- Status indicators: Active (green), Expired (red), Unused (gray)
- Action buttons row at bottom

**Search & Filters**:
- Sticky search bar at top
- Filter chips below search (Game, Status, Device Limit)
- Clear all filters option
- Results count display

### Admin-Specific Components

**Reseller Management**:
- Reseller cards with avatar placeholder
- Credit display prominent (text-xl)
- Quick actions: Add Credits, View Keys, Ban/Unban
- Expandable section showing reseller's key statistics

**Referral Token Generator**:
- Credit amount input with preset buttons (50, 100, 200, 500)
- Token display with copy functionality
- Token history list below

**API Documentation**:
- Code snippets with syntax highlighting
- Collapsible endpoint sections
- Method badges (GET/POST) with distinct styling
- Copy code button on each snippet
- Example requests/responses in monospace

**Database Backup**:
- Large "Export Database" button
- Last backup timestamp
- Download format options (JSON)
- Progress indicator during export

### Reseller-Specific Components

**Credit Display**:
- Large credit counter at top of overview
- Visual indicator of credit level (progress bar)
- Transaction history list

**Key Generation Workflow**:
- Multi-step form feel (even if single page)
- Clear section divisions
- Preview of key configuration before generation
- Success state with generated keys display

## Animations & Interactions

**Minimal Animation Strategy**:
- Fade transitions for page navigation (150ms)
- Slide-up for modals and bottom sheets
- Subtle scale on button press (active:scale-95)
- Loading spinners for async operations
- **No** elaborate scroll animations or parallax effects

## Accessibility

- Touch targets minimum 44px height
- High contrast text on dark backgrounds
- Focus visible states on all interactive elements
- Semantic HTML structure
- Screen reader friendly labels
- Sticky headers remain accessible during scroll

## Images & Branding

**Logo/Branding**:
- XZOD MOD wordmark at top of login pages
- Simple icon in navigation bar
- No hero images required (utility application)

**Icons**:
- React Icons library (lucide-react or heroicons via CDN)
- Consistent 20px-24px sizing
- Purple accent on active states

## Mobile-Specific Patterns

- Pull-to-refresh on data lists
- Bottom sheet modals instead of centered modals
- Toast notifications at top (not blocking navigation)
- Infinite scroll for long lists with "Load More" fallback
- Haptic feedback simulation on critical actions (via subtle animations)

---

**Design Philosophy**: XZOD MOD is a professional, mobile-exclusive admin and reseller management tool. Every pixel serves the purpose of efficient key management, credit tracking, and system administration. The purple/black theme creates a distinctive, premium feel while maintaining the clarity needed for data-heavy operations.