# EQ-T Hostinger Deployment Guide

This guide explains how to deploy EQ-T to Hostinger with MySQL database.

## Prerequisites

1. Hostinger Business or Cloud hosting plan with Node.js support
2. MySQL database created in Hostinger
3. SMTP credentials for admin@eq-t.app (GoDaddy)

## Step 1: Prepare Your MySQL Database

1. Log into Hostinger hPanel
2. Go to **Databases > MySQL Databases**
3. Create a new database (e.g., `eqt_production`)
4. Note your credentials:
   - Database name
   - Username
   - Password
   - Host (usually `localhost` or a hostname like `mysql.hostinger.com`)

## Step 2: Import the Database Schema

1. Go to **Databases > phpMyAdmin** in Hostinger
2. Select your database
3. Click **Import**
4. Upload the file: `scripts/mysql-schema.sql`
5. Click **Go** to execute

## Step 3: Set Environment Variables in Hostinger

In your Hostinger Node.js app settings, add these environment variables:

| Variable | Value |
|----------|-------|
| `MYSQL_URL` | `mysql://USERNAME:PASSWORD@HOST:3306/DATABASE` |
| `SMTP_HOST` | `smtpout.secureserver.net` |
| `SMTP_PORT` | `465` |
| `SMTP_USER` | `admin@eq-t.app` |
| `SMTP_PASS` | Your email password |
| `SESSION_SECRET` | `af8fab1fd6260c712c64b3b6255acb7af23457d9d017d96e8189058195c27d55` |
| `NODE_ENV` | `production` |

Replace USERNAME, PASSWORD, HOST, and DATABASE with your actual MySQL credentials.

## Step 4: Prepare Files for Upload

Before uploading, you need to modify two files to use MySQL instead of PostgreSQL:

1. In `server/routes.ts`, change line 3:
   ```typescript
   // FROM:
   import { db } from "./db";
   // TO:
   import { db } from "./db-mysql";
   ```

2. In `server/routes.ts`, change line 8-12:
   ```typescript
   // FROM:
   import { ... } from "@shared/schema";
   // TO:
   import { ... } from "../shared/schema-mysql";
   ```

3. In `server/storage.ts`, change line 1-6:
   ```typescript
   // FROM:
   import { ... } from "@shared/schema";
   // TO:
   import { ... } from "../shared/schema-mysql";
   ```

4. In `server/storage.ts`, change line 7:
   ```typescript
   // FROM:
   import { db } from "./db";
   // TO:
   import { db } from "./db-mysql";
   ```

## Step 5: Upload to Hostinger

### Via GitHub (Recommended)
1. Push your code to GitHub
2. In Hostinger, select **GitHub** as deployment source
3. Connect your repository
4. Set build command: `npm install && npm run build`
5. Set start command: `npm start`
6. Deploy

### Via ZIP Upload
1. First, build the project in Replit Shell:
   ```bash
   npm run build
   ```
   This creates the `dist/` folder with compiled code.

2. Create a ZIP containing these folders/files:
   - `dist/` (the compiled frontend and backend)
   - `package.json`
   - `package-lock.json`

3. Upload the ZIP in Hostinger's Node.js app settings
4. Deploy

## Step 6: Seed the Database

After deployment, you need to populate the database with initial data.

### Option 1: Via Hostinger Terminal (if available)
```bash
MYSQL_URL="your-connection-string" npx tsx scripts/seed-mysql.ts
```

### Option 2: Via phpMyAdmin
1. Export data from your development database using `scripts/export-seed-data.ts`
2. Use phpMyAdmin to import the data manually

### Option 3: Run Locally
```bash
MYSQL_URL="mysql://user:pass@host:3306/db" npx tsx scripts/seed-mysql.ts
```

## Step 7: Verify Deployment

1. Visit your deployed URL
2. Try logging in with:
   - **Admin**: eqt.mgmt@gmail.com / eqtadm2025
   - **User**: t.anbarasu@gmail.com / eqtuser2025
3. Test the forgot password feature to verify emails work

## Troubleshooting

### Build Fails
- Check that all environment variables are set
- Verify Node.js version is 18 or higher

### Database Connection Error
- Verify MYSQL_URL format: `mysql://user:password@host:port/database`
- Check if MySQL host allows external connections
- Try using `127.0.0.1` instead of `localhost`

### Emails Not Sending
- Verify SMTP credentials are correct
- Check if GoDaddy allows SMTP from external servers
- Try port 587 if 465 doesn't work

### 502/503 Errors
- Check Hostinger logs for startup errors
- Verify the start command is correct: `npm start`
- Make sure PORT environment variable is not hardcoded

## File Structure for Deployment

```
dist/
  index.cjs          # Compiled server
  public/            # Compiled frontend assets
package.json
package-lock.json
scripts/
  seed-mysql.ts      # Database seeder
  seed-data.json     # Seed data
  mysql-schema.sql   # Database schema
```

## Support

If you encounter issues, check:
1. Hostinger deployment logs
2. Node.js app logs in hPanel
3. MySQL error logs in phpMyAdmin
