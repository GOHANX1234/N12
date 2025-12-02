# XZOD MOD - Admin & Reseller Key Management Panel

## Project Overview
XZOD MOD is a comprehensive admin and reseller key management panel for game licensing (FREE FIRE and BGMI). Built with a mobile-first design philosophy and a premium purple/black theme.

## Tech Stack
- **Frontend**: React, TypeScript, Tailwind CSS, Shadcn UI, React Icons
- **Backend**: Node.js, Express, TypeScript
- **Database**: MongoDB Atlas
- **State Management**: Zustand, TanStack Query
- **Authentication**: JWT tokens

## Features

### Authentication
- Admin login (default: username: `gohan`, password: `joizubben`)
- Reseller login
- Reseller registration with referral token

### Admin Panel
- **Overview**: Dashboard with real-time statistics
- **Manage Resellers**: Full reseller and key control
  - Add/deduct credits with real-time updates
  - Ban/unban resellers
  - View all keys for any reseller
  - Individual key actions: Info, Copy, Pause/Unpause, Reset, Delete
  - Bulk key actions: Pause All, Unpause All, Reset All, Delete All
  - Key filtering by status (Active, Unused, Paused, Expired) and game
  - Real-time updates (5s polling for resellers, 3s for keys)
- **Referral Tokens**: Generate tokens with bound credit amounts
- **App Updates**: Manage app version updates for games
  - Button name customization (Download, Update, etc.)
  - Active/Inactive status toggle (controls visibility in apps)
  - Full edit support for existing updates
  - Delete confirmation dialog
- **Database Backup**: Export all MongoDB data as JSON
  - Backup history showing all previous downloads
  - File details: filename, size, date/time
  - Collection counts: resellers, keys, tokens, devices
  - Backups logged in audit logs with cyan badge
- **API Documentation**: Integration guide for apps

### Reseller Panel
- **Overview**: Credit balance, key statistics
- **Generate Keys**: Create keys with game selection, device limit, expiry
- **Manage Keys**: Search, filter, and delete keys

### Key System
- Games: FREE FIRE, BGMI
- Device limits: 1 or 2 devices per key
- Expiry: 3 days, 7 days, or 1 month
- Keys activate on first use
- Custom key generation option
- Bulk key generation (up to 100)

### Credit System
- Maximum credits per reseller: 1000
- Maximum credits per referral token: 1000
- Atomic updates with race condition protection
- Frontend validation with dynamic feedback
- Schema-level validation (min: 0, max: 1000 for resellers)

## API Endpoints

### Public API (for apps)
- `POST /api/key/validate` - Validate key and register device
- `GET /api/key/check/:key` - Quick key status check
- `GET /api/update/check/:game` - Check for app updates

### Admin API
- `POST /api/admin/login` - Admin authentication
- `GET /api/admin/stats` - Dashboard statistics
- `GET /api/admin/resellers` - List all resellers
- `POST /api/admin/resellers/:id/credits` - Add credits
- `POST /api/admin/resellers/:id/deduct-credits` - Deduct credits
- `POST /api/admin/resellers/:id/ban` - Ban/unban reseller
- `GET /api/admin/resellers/:id/all-keys` - Get all keys for a reseller
- `POST /api/admin/resellers/:resellerId/keys/:keyId/reset` - Reset single key
- `POST /api/admin/resellers/:resellerId/keys/reset-all` - Reset all keys
- `POST /api/admin/resellers/:resellerId/keys/:keyId/pause` - Pause single key
- `POST /api/admin/resellers/:resellerId/keys/:keyId/unpause` - Unpause single key
- `POST /api/admin/resellers/:resellerId/keys/pause-all` - Pause all keys
- `POST /api/admin/resellers/:resellerId/keys/unpause-all` - Unpause all keys
- `DELETE /api/admin/resellers/:resellerId/keys/:keyId` - Delete single key
- `DELETE /api/admin/resellers/:resellerId/keys` - Delete all keys
- `GET/POST /api/admin/tokens` - Manage referral tokens
- `GET/POST/DELETE /api/admin/updates` - Manage app updates
- `GET /api/admin/backup` - Export database
- `GET /api/admin/backup/history` - Get backup download history

### Reseller API
- `POST /api/reseller/register` - Create account with referral token
- `POST /api/reseller/login` - Reseller authentication
- `GET /api/reseller/stats` - Dashboard statistics
- `GET /api/reseller/credits` - Get credit balance
- `POST /api/reseller/keys/generate` - Generate new keys
- `GET /api/reseller/keys` - List reseller's keys
- `DELETE /api/reseller/keys/:id` - Delete a key

## Database Collections
- `admins` - Admin accounts
- `resellers` - Reseller accounts with credits
- `keys` - Generated license keys
- `referraltokens` - Referral codes with credit amounts
- `appupdates` - App version configurations
- `deviceregistrations` - Device ID tracking
- `auditlogs` - Action logging
- `backuphistories` - Database backup download records

## Environment Variables
- `MONGODB_URI` - MongoDB Atlas connection string
- `SESSION_SECRET` - JWT signing secret

## Development
The app runs on port 5000. Use `npm run dev` to start the development server.

## Recent UI Updates

### Admin Panel
- Modern gradient headers with icon badges across all pages
- Bottom navigation visible on both mobile and desktop modes
- Mobile: Bottom nav with drawer menu for additional items
- Desktop: Full bottom navigation bar with all menu items
- Consistent styling with purple/black theme
- Updates page uses FiDownloadCloud icon for semantic clarity

### Reseller Panel  
- Gradient headers matching admin panel design
- Overview: XZOD MOD branding with user avatar
- Keys: Blue key icon badge header
- Generate: Green zap icon with animated shining credits box
- Bottom navigation visible on both mobile and desktop modes (matches admin panel)
- Mobile: Bottom nav with 3 main items + Logout
- Desktop: Full bottom navigation bar with consistent styling

### CSS Animations
- `shine-effect` class for polished/shining animation on credit displays
