# EQ-T: Build Your EQ through Micro-practices

## Overview
EQ-T is a full-stack web application for practicing emotional intelligence skills through daily micro-practices. Users can select skills to focus on, complete short practices, earn XP, maintain streaks, and unlock achievements. Administrators can manage all aspects of the platform including users, skills, practices, nudges, and achievements.

## Tech Stack
- **Frontend**: React 18 with TypeScript, Vite, TailwindCSS, shadcn/ui
- **Backend**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: Token-based (Bearer tokens stored in localStorage) with bcrypt password hashing
- **State Management**: TanStack Query (React Query v5)
- **Routing**: Wouter

## Project Structure
```
client/
  src/
    components/     # Reusable UI components
    lib/            # Auth context, theme provider, query client
    pages/          # Route pages (login, register, dashboard, admin/*)
    hooks/          # Custom hooks (use-toast, use-mobile)
server/
  db.ts            # Database connection
  storage.ts       # Data access layer (DatabaseStorage)
  routes.ts        # API endpoints
  index.ts         # Server entry point
shared/
  schema.ts        # Database schema and types (Drizzle + Zod)
```

## Database Schema
- **users**: User accounts with XP, level, streak tracking
- **skills**: EQ skills (empathy, creativity, etc.)
- **microPractices**: Individual practices (can be linked to multiple skills)
- **practiceSkills**: Junction table for many-to-many practice-skill relationship
- **userSkills**: User's selected skills
- **practiceLogs**: Completed practice records (with skillId for per-skill tracking)
- **achievements**: Badges users can earn
- **userAchievements**: Earned achievements
- **nudges**: Notification/reminder configurations
- **resources**: Learning resources (videos, books, articles) linked to skills
- **authTokens**: Token-based authentication storage

## Key Features
1. **User Authentication**: Email/password registration, login, password reset
2. **Skill Management**: Users select skills to practice, admins manage skill catalog
3. **Micro-Practices**: Short exercises with XP rewards and difficulty levels
4. **Gamification**: XP system, levels, daily streaks, achievements
5. **Learning Resources**: Skill-specific videos, books, and articles for users
6. **Admin Dashboard**: Full CRUD for all entities, platform statistics
7. **Dark/Light Mode**: Theme toggle with system preference detection

## API Routes
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user
- `GET /api/skills` - List active skills (public)
- `GET /api/user/dashboard` - User dashboard data
- `GET /api/user/skills` - User's selected skills
- `POST /api/user/skills` - Update user's selected skills
- `POST /api/user/practices/complete` - Complete a practice
- `GET /api/user/achievements` - User's achievements
- `GET /api/resources` - Get learning resources (with optional skill filter)
- `GET /api/admin/*` - Admin endpoints for CRUD operations (users, skills, practices, nudges, achievements, resources)

## Running the App
1. The app runs on port 5000
2. Use `npm run dev` to start development
3. Use `npm run db:push` to sync database schema

## Production Deployment

### Database Support
The application supports both PostgreSQL (development on Replit) and MySQL (production hosting).

#### PostgreSQL (Replit Development)
- Schema: `shared/schema.ts`
- DB Connection: `server/db.ts`
- Config: `drizzle.config.ts`
- Seed Script: `scripts/seed-production.ts`

#### MySQL (Production Hosting)
- Schema: `shared/schema-mysql.ts`
- DB Connection: `server/db-mysql.ts`
- Config: `drizzle-mysql.config.ts`
- SQL Schema: `scripts/mysql-schema.sql`
- Seed Script: `scripts/seed-mysql.ts`

### Seed Scripts
Located in `scripts/` directory:

1. **Export seed data from development**:
   ```bash
   npx tsx scripts/export-seed-data.ts
   ```
   This exports all skills, practices, resources, achievements, and user credentials to `scripts/seed-data.json`

2. **Seed PostgreSQL (Replit)**:
   ```bash
   npx tsx scripts/seed-production.ts
   ```

3. **Seed MySQL (External Hosting)**:
   ```bash
   # First, run the SQL schema file on your MySQL database
   # Then run the seed script:
   MYSQL_URL="mysql://user:password@host:port/database" npx tsx scripts/seed-mysql.ts
   ```

### MySQL Deployment Steps
1. Import the schema: Run `scripts/mysql-schema.sql` on your MySQL database
2. Set the `MYSQL_URL` environment variable with your MySQL connection string
3. Copy `server/db-mysql.ts` and `shared/schema-mysql.ts` to your production server
4. Update your server imports to use `db-mysql` instead of `db`
5. Run the seed script: `npx tsx scripts/seed-mysql.ts`

### Default Credentials (Production)
- **Admin**: eqt.mgmt@gmail.com / eqtadm2025
- **User**: t.anbarasu@gmail.com / eqtuser2025

Note: Users should change their passwords after first login.

## Email Functionality
The app uses Nodemailer to send emails from admin@eq-t.app:
- **Welcome Email**: Sent automatically when a new user registers
- **Password Reset Email**: Sent when user requests password reset via forgot password

Email service: `server/email.ts`

## Environment Variables
- `DATABASE_URL` - PostgreSQL connection string (Replit development)
- `SMTP_HOST` - SMTP server hostname
- `SMTP_PORT` - SMTP server port (usually 587 for TLS)
- `SMTP_USER` - SMTP username (email address)
- `SMTP_PASS` - SMTP password or app-specific password
- `MYSQL_URL` - MySQL connection string (production hosting)
- `SESSION_SECRET` - Session encryption secret

## User Preferences
- Theme preference stored in localStorage
- Session persists for 7 days

## Recent Changes
- Many-to-many relationship: Micro-practices can now be assigned to multiple skills via junction table
- Per-skill completion tracking: Practice completion is tracked per skill (a practice can be completed separately for each skill it belongs to)
- Renamed "Practices" to "Micro-practices" throughout the UI
- Added new endpoint `/api/user/practices` to fetch all micro-practices for user's selected skills
- Added resources section for skill-specific learning materials (videos, books, articles)
- Migrated from session-based to token-based authentication
- Admin dashboard with user, skill, practice, nudge, achievement, and resource management
- User dashboard with gamification (XP, levels, streaks, achievements)
- User resources page with skill-based filtering
