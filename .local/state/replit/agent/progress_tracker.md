[x] 1. Install the required packages
[x] 2. Restart the workflow to see if the project is working
[x] 3. Verify the project is working using the feedback tool
[x] 4. Inform user the import is completed and they can start building, mark the import as completed using the complete_project_import tool

## Branding Update: DEXX-TER → XZOD MOD
[x] 5. Updated client/index.html - title and meta description
[x] 6. Updated client/src/components/dexter-logo.tsx - logo text
[x] 7. Updated client/src/pages/admin-login.tsx - h1 and toast message
[x] 8. Updated client/src/pages/reseller-login.tsx - h1
[x] 9. Updated client/src/pages/reseller-register.tsx - h1
[x] 10. Updated client/src/pages/admin/overview.tsx - header (XZ initials + XZOD MOD)
[x] 11. Updated client/src/pages/admin/backup.tsx - backup filename
[x] 12. Updated client/src/pages/reseller/overview.tsx - header
[x] 13. Updated design_guidelines.md - all references
[x] 14. Updated replit.md - all references

## Reseller Overview - Recent Activity Feature
[x] 15. Added new API endpoint /api/reseller/keys/recent - returns last 5 generated keys
[x] 16. Replaced "Quick Start" box with "Recent Activity" section showing:
    - Last 5 generated keys with game type icons (orange for FF, blue for BGMI)
    - Key value with copy-to-clipboard functionality
    - Loading skeleton state
    - Empty state with helpful message when no keys exist
[x] 17. Updated key status display to show all 4 exact statuses:
    - Active (green badge) - key is activated and in use
    - Unused (blue badge) - key generated but not yet activated
    - Paused (yellow badge) - key is paused by reseller
    - Expired (red badge) - key has passed its expiry date

## Navigation Icons Consistency
[x] 18. Updated reseller-nav.tsx navigation icons to match page headers:
    - Generate: Changed from FiKey to FiZap (matches green header icon)
    - Keys: Changed from FiList to FiKey (matches blue header icon)

## JWT/Session Cache Bug Fix
[x] 19. Fixed React Query cache not clearing on logout - previous reseller data was persisting
    - Added queryClient.clear() and queryClient.cancelQueries() to logout handlers
    - Cache is now cleared on both admin and reseller logout
    - Cache is also cleared on login to ensure fresh data for new user
    - Cache is cleared when user is banned (checkBanStatus)
    - Real-time features remain unaffected (refetch intervals continue working)

## Admin Panel - Enhanced Reseller Management
[x] 20. Added admin API routes for managing reseller keys:
    - POST /api/admin/resellers/:resellerId/keys/:keyId/reset - Reset single key
    - POST /api/admin/resellers/:resellerId/keys/reset-all - Reset all keys
    - POST /api/admin/resellers/:resellerId/keys/:keyId/pause - Pause single key
    - POST /api/admin/resellers/:resellerId/keys/:keyId/unpause - Unpause single key
    - POST /api/admin/resellers/:resellerId/keys/pause-all - Pause all keys
    - POST /api/admin/resellers/:resellerId/keys/unpause-all - Unpause all keys
    - DELETE /api/admin/resellers/:resellerId/keys/:keyId - Delete single key
    - DELETE /api/admin/resellers/:resellerId/keys - Delete all keys
    - GET /api/admin/resellers/:id/all-keys - Get all keys for a reseller

[x] 21. Added credit deduction feature for admin:
    - POST /api/admin/resellers/:id/deduct-credits - Deduct credits from reseller
    - Validates that reseller has enough credits before deducting
    - Real-time update with refetch interval of 5000ms

[x] 22. Redesigned admin resellers page with:
    - Full key management for each reseller (expand to view/manage keys)
    - Add/Deduct credits with quick amount buttons
    - Proper key status display (Active, Unused, Paused, Expired) with colored badges
    - Individual key actions: Info, Copy, Pause/Unpause, Reset, Delete
    - Bulk actions: Pause All, Unpause All, Reset All, Delete All
    - Key filtering by status and game type
    - Key details dialog with full information
    - Professional responsive design for mobile and desktop
    - Real-time updates with refetch intervals (5s for resellers, 3s for keys)

## Admin Overview - Recent Activity Feature
[x] 23. Replaced "Quick Actions" card with "Recent Activity" section on admin overview page:
    - Added new API endpoint GET /api/admin/logs/recent - returns last 5 audit logs
    - Shows last 5 audit logs with action type badges, timestamps, and details
    - Admin/reseller user type icons (shield for admin, user for reseller)
    - Color-coded action badges matching the audit logs page
    - "View All" link to navigate to full audit logs page
    - Loading skeleton state and empty state handling
    - Real-time updates with 10s refetch interval

## Admin Resellers - Ban Confirmation Dialog
[x] 24. Added confirmation dialog when banning/unbanning a reseller:
    - Confirmation dialog with reseller username and clear warning message
    - Different styling for ban (destructive) vs unban (default)
    - Cancel button to abort action
    - Loading state during mutation
    - Proper dialog state management

## Admin Tokens - Delete Unused Tokens Feature
[x] 25. Added ability to delete unused referral tokens:
    - Added new API endpoint DELETE /api/admin/tokens/:id
    - Backend validates token exists and is not used before deleting
    - Creates audit log entry for deleted tokens
    - Delete button with trash icon on unused token cards
    - Confirmation dialog showing token value and credit amount
    - Loading state during deletion
    - Cache invalidation after successful deletion

## Optional Credits for Referral Tokens
[x] 26. Made credit amount optional when creating referral tokens:
    - Updated ReferralToken schema to allow min: 0 (was min: 1)
    - Updated POST /api/admin/tokens to default to 0 credits if not specified
    - Added robust validation for creditAmount (handles NaN, whitespace, invalid strings)
    - Updated frontend to show credits as optional with "(optional, max 1000)" label
    - Added 0 to preset amount buttons
    - Button shows "(0 credits)" when input is empty
    - Updated placeholder text to "Enter credits (leave empty for 0)"
    - Reseller registration with 0-credit token correctly assigns 0 credits

## Database Backup History Feature
[x] 27. Added BackupHistory model in MongoDB to track all backup downloads:
    - Stores filename, file size, and counts for each collection
    - Tracks which admin created the backup
    - Timestamps for each backup

[x] 28. Added API endpoints for backup history:
    - GET /api/admin/backup/history - Returns last 50 backup records
    - Updated GET /api/admin/backup to create BackupHistory entry on each backup

[x] 29. Updated backup endpoint to log backups in audit logs:
    - Action type: "database_backup"
    - Details include counts for resellers, keys, tokens, and devices

[x] 30. Updated backup.tsx frontend to display backup history:
    - New "Backup History" section showing all previous backups
    - Each backup shows filename, date/time, file size
    - Badge indicators for resellers, keys, tokens, and devices counts
    - Scrollable list with max height of 400px
    - Refresh button to reload history
    - Loading skeleton state and empty state handling
    - Real-time updates with 10s refetch interval

[x] 31. Added backup action color styling to logs page:
    - "database_backup" action now shows cyan colored badge
    - Added colors for reset, pause, unpause, and admin delete actions

## Reseller Profile Page Feature
[x] 32. Added tokenVersion field to Reseller model for session invalidation:
    - tokenVersion field in IReseller interface
    - Default value of 0 in ResellerSchema
    - Incremented when password or username is changed

[x] 33. Updated JWT token generation to include tokenVersion:
    - Reseller login now includes tokenVersion in JWT payload
    - verifyResellerToken middleware checks tokenVersion against database
    - Mismatched tokenVersion returns forceLogout: true response

[x] 34. Added WebSocket server for real-time logout notifications:
    - WebSocket server on /ws/reseller path
    - Tracks connections by reseller ID
    - Broadcasts FORCE_LOGOUT message when credentials change
    - Authenticates WebSocket connections with JWT token

[x] 35. Created backend API endpoints for profile management:
    - GET /api/reseller/profile - Returns profile details (username, credits, referralToken, createdAt)
    - POST /api/reseller/profile/change-username - Change username with password verification
    - POST /api/reseller/profile/change-password - Change password with current password verification
    - Both endpoints increment tokenVersion to invalidate all sessions
    - Both endpoints broadcast credential change via WebSocket
    - Creates audit log entries for credential changes

[x] 36. Created reseller Profile page with full functionality:
    - Shows alphabetic avatar with user initials
    - Displays username with active/inactive/suspended badge
    - Shows account registration date with "time ago" format
    - Displays available credits
    - Shows used referral token
    - Change Username button with dialog
    - Change Password button with dialog
    - Password visibility toggles
    - Confirmation dialogs before credential changes
    - Security notice about logout behavior

[x] 37. Added WebSocket hook for real-time logout:
    - useResellerWebSocket hook manages WebSocket connection
    - Authenticates with JWT token on connection
    - Listens for FORCE_LOGOUT events
    - Automatically logs out user and redirects to login
    - Reconnects on connection loss

[x] 38. Updated reseller navigation to include Profile:
    - Added Profile nav item with FiUser icon
    - Profile route at /reseller/profile

[x] 39. Updated App.tsx routing:
    - Added ResellerProfile import
    - Added /reseller/profile route with ResellerRoute wrapper

[x] 40. Integrated WebSocket hook into all reseller pages:
    - overview.tsx
    - generate.tsx
    - keys.tsx
    - profile.tsx

## 24-Hour Automatic Session Expiration Feature
[x] 41. Created JWT token decoder utility (client/src/lib/token-utils.ts):
    - decodeJWT() - Decodes JWT token payload without verification
    - isTokenExpired() - Checks if token has expired
    - getTokenExpirationTime() - Gets expiration timestamp from token
    - getTimeUntilExpiration() - Returns milliseconds until expiration
    - formatTimeRemaining() - Human-readable time remaining string
    - Proper Base64URL padding support for token decoding

[x] 42. Created useAdminTokenExpiration hook (client/src/hooks/use-admin-token-expiration.ts):
    - Periodic token expiration check every 60 seconds
    - 5-minute warning toast before session expires
    - Automatic logout when token expires
    - Cache clearing and redirect to login

[x] 43. Created useResellerTokenExpiration hook (client/src/hooks/use-reseller-token-expiration.ts):
    - Same functionality as admin hook for resellers
    - Redirects to reseller login on expiration

[x] 44. Updated queryClient.ts with ForceLogoutManager class:
    - Centralized force logout handling with callback lifecycle management
    - Pending logout reason buffering for pre-mount triggers
    - Token expiration check before each API request
    - 401 response handling triggers force logout
    - forceLogout flag in response triggers immediate logout

[x] 45. Created SessionExpirationProvider component:
    - Wraps entire app for consistent session monitoring
    - Uses refs to maintain stable callbacks across re-renders
    - Separate initialization and update effects for reliable callback lifecycle
    - Handles both admin and reseller logout with proper redirects
    - Integrates admin and reseller token expiration hooks

[x] 46. Updated App.tsx with SessionExpirationProvider:
    - Provider wraps all routes for global session monitoring
    - Proper cleanup on unmount
