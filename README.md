# Dia Balance

**Track. Analyze. Understand.** Your complete diabetes management toolkit in one app.

**Live site:** https://dia-balance.app

Dia Balance is a mobile-first, responsive web application designed to help individuals manage their diabetes by tracking health metrics, medications, food intake, exercise, sleep, and other relevant factors. The application provides comprehensive analytics and insights to help users understand patterns and make informed decisions about their health.

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Development](#development)
- [Database Setup](#database-setup)
- [Scripts](#scripts)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [License](#license)

## Features

### 🔐 Authentication

- Email-based authentication with one-time code verification
- Secure session management using NextAuth.js
- Self-service access requests, approved by an admin at `/admin`
- Protected routes, enforced in `src/proxy.ts`
- Account deletion from Settings, including all records and photos

### 📊 Dashboard

- **Action Logger**: Quick-add floating action button to log various health metrics
- **Action Types Supported**:
  - **Blood Glucose**: Readings with context (fasting, pre-meal, post-meal, bedtime)
  - **Insulin**: Dosage tracking with type and units
  - **Medication**: Name, dosage, and timing
  - **Food**: Meal descriptions, carbs, timing and an optional photo
  - **Exercise**: Type, duration, and intensity tracking
  - **Sleep**: Hours and quality rating
  - **Symptoms**: Description and severity tracking
  - **Weight**: Value and unit tracking
  - **Hydration**: Amount tracking
  - **Blood Pressure**: Systolic and diastolic readings
- **Recent Actions Feed**: Chronological list of all logged actions with edit/delete capabilities
- **Offline Support**: Queue actions when offline, sync automatically when connection is restored

### 📈 Analytics & Insights

- **Interactive Visualizations**:
  - Blood glucose trends over time, time in range and daily glucose profile
  - Blood pressure trends
  - Insulin vs. glucose correlations
  - Exercise impact analysis
  - Sleep quality trends
  - Weight progress tracking
  - Hydration daily/weekly totals
- **Date Range Filtering**: Custom date ranges and preset options (today, yesterday, last 7/14/30 days)
- **Summaries**: Averages, changes and correlations calculated from logged data
- **Data Export**: Download filtered data as a PDF report or CSV file

### 🎨 User Experience

- Mobile-responsive design optimized for touch interactions
- Dark mode support for low-light viewing
- Color-coded action types for quick recognition
- Real-time updates and synchronization
- Accessible design following WCAG guidelines
- Toast notifications for user feedback

## Tech Stack

Exact versions are in [`package.json`](package.json).

- **App**: [Next.js](https://nextjs.org/) (App Router), [React](https://react.dev/), [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/), [Lucide](https://lucide.dev/) icons
- **Database**: [PostgreSQL](https://www.postgresql.org/) with [Prisma](https://www.prisma.io/)
- **Authentication**: [NextAuth.js](https://next-auth.js.org/)
- **Charts**: [Recharts](https://recharts.org/)
- **Validation**: [Zod](https://zod.dev/)
- **PDF export**: [jsPDF](https://github.com/parallax/jsPDF)
- **Email**: [Resend](https://resend.com/)
- **Food photos**: [Cloudflare R2](https://developers.cloudflare.com/r2/)
- **Testing**: [Jest](https://jestjs.io/), [Playwright](https://playwright.dev/)

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js**: v24.11.1 (see [`.node-version`](.node-version))
- **Yarn**: Package manager (v1.22.22 or later)
- **Docker & Docker Compose**: For local PostgreSQL database
- **Git**: Version control

## Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd dia-balance
   ```

2. **Install dependencies**

   ```bash
   yarn install
   ```

3. **Set up environment variables**

   ```bash
   cp .env.example .env
   ```

   Edit `.env` with your configuration (see [Configuration](#configuration))

4. **Start the PostgreSQL database**

   ```bash
   docker-compose up -d
   ```

5. **Run database migrations**

   ```bash
   yarn prisma migrate deploy
   ```

6. **Generate Prisma Client**

   ```bash
   yarn prisma generate
   ```

7. **Seed the database (optional)**

   ```bash
   yarn prisma db seed
   ```

8. **Start the development server**

   ```bash
   yarn dev
   ```

9. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## Configuration

### Environment Variables

[`.env.example`](.env.example) lists every variable. The main ones are:

| Variable                                                                      | Purpose                                                             | Needed locally   |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------- | ---------------- |
| `DATABASE_URL`                                                                | PostgreSQL connection string                                        | Yes              |
| `NEXTAUTH_SECRET`                                                             | Signs sessions                                                      | Yes              |
| `NEXTAUTH_URL`                                                                | The app's URL                                                       | Yes              |
| `ADMIN_EMAILS`                                                                | Comma-separated emails that can approve access requests at `/admin` | To use `/admin`  |
| `EMAIL_FROM`                                                                  | Sender address, on a domain verified in Resend                      | No               |
| `RESEND_API_KEY`                                                              | Sends email                                                         | No               |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` | Food photo storage                                                  | To upload photos |

In development, emails (including sign-in codes) are printed to the console instead of being sent.

### Generating NEXTAUTH_SECRET

Generate a secure secret for NextAuth:

```bash
openssl rand -base64 32
```

### Docker Compose Configuration

The `docker-compose.yml` file includes a PostgreSQL service with the following default values (can be overridden with environment variables):

- **Database**: `dia-balance_db`
- **User**: `dia-balance_user`
- **Password**: `dia-balance_password`
- **Port**: `5432`

To customize, create a `.env` file or set environment variables:

```env
POSTGRES_DB=your_database_name
POSTGRES_USER=your_username
POSTGRES_PASSWORD=your_password
POSTGRES_PORT=5432
```

## Development

### Project Structure

- `src/app/`: pages and API routes. Each signed-in page is a server component, with its interactive part in a `*Client.tsx` file next to it.
- `src/components/`: shared React components
- `src/lib/`: authentication, validation, dates, email, storage and PDF export
- `src/proxy.ts`: route protection
- `prisma/`: database schema, migrations and seed scripts
- `e2e/`: Playwright tests. Unit tests are in `__tests__/` folders next to the code they cover.

### How It Works

#### Authentication Flow

1. A new user requests access at `/request-access`
2. An admin approves the request at `/admin`, and the user is notified by email
3. The user enters their email address and receives a one-time code
4. The user enters the code, and NextAuth.js creates the session

The app gives the same response whether or not an address has an account.

#### Action Tracking

- Actions are logged through a modal form with type-specific fields
- Data is validated using Zod schemas before submission
- Actions are stored in PostgreSQL with proper indexing for performance
- Real-time updates reflect changes immediately in the UI

#### Offline Support

- Actions are queued in `localStorage` when offline
- When connection is restored, queued actions sync automatically
- Failed syncs are retried on next connection
- User receives feedback via toast notifications

#### Analytics Processing

- Server-side data aggregation for performance
- Date range filtering with timezone-aware handling
- Averages, daily totals and correlations are calculated from the logged data
- Visualizations rendered client-side using Recharts

## Database Setup

### Running Migrations

Apply database migrations:

```bash
yarn prisma migrate deploy
```

### Creating New Migrations

After modifying `prisma/schema.prisma`:

```bash
yarn prisma migrate dev --name your_migration_name
```

### Database Seeding

Seed the database with sample data:

```bash
yarn prisma db seed
```

The seed script creates a demo user and sample actions for testing.

### Prisma Studio

Open Prisma Studio to view and edit data:

```bash
yarn prisma studio
```

## Scripts

### Development

```bash
yarn dev          # Start development server
yarn build        # Build for production
yarn start        # Start production server
```

### Code Quality

```bash
yarn lint         # Run ESLint
yarn lint:fix     # Run ESLint with auto-fix and format with Prettier
yarn format       # Format code with Prettier
yarn format:check # Check formatting without making changes
yarn type-check   # Run TypeScript type checking
```

### Tests

```bash
yarn test         # Run unit tests
yarn test:e2e     # Run Playwright tests
```

The Playwright tests need a migrated database, and add a test user to the one in `DATABASE_URL`. Run `yarn playwright install chromium` once first.

### Database

```bash
yarn prisma generate        # Generate Prisma Client
yarn prisma migrate dev     # Create and apply migration
yarn prisma migrate deploy  # Apply migrations (production)
yarn prisma studio          # Open Prisma Studio
yarn prisma db seed         # Seed database
```

## Deployment

### Prerequisites for Production

1. **Set up a PostgreSQL database** (e.g., Supabase, Railway, or AWS RDS)
2. **Configure environment variables** in your hosting platform
3. **Set up email service** (Resend recommended)

### Environment Variables for Production

Ensure these are set in your hosting platform:

- `DATABASE_URL` - Production PostgreSQL connection string
- `NEXTAUTH_SECRET` - Secure random secret (generate with `openssl rand -base64 32`)
- `NEXTAUTH_URL` - Your production URL (e.g., `https://yourdomain.com`)
- `RESEND_API_KEY` - Resend API key for email sending
- `EMAIL_FROM` - Sender address, on a domain verified in Resend
- `ADMIN_EMAILS` - Emails that can approve access requests
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` - Food photo storage. The bucket's CORS rules must allow `PUT` requests from your production URL.

### Deployment Platforms

The application can be deployed to any platform supporting Node.js:

- **Railway**: Supports PostgreSQL and automatic deployments
- **Render**: Full-stack hosting with PostgreSQL
- **AWS**: Use Amplify or EC2 with RDS
- **DigitalOcean**: App Platform with managed PostgreSQL

### Post-Deployment

After deployment:

1. Verify environment variables are set correctly
2. Request access, approve it at `/admin` and sign in
3. Monitor application logs for errors

`yarn start` applies pending database migrations before starting the server.

## Contributing

Contributions are welcome! Please follow these guidelines:

1. **Fork the repository**
2. **Create a feature branch** (`git checkout -b feature/amazing-feature`)
3. **Make your changes** following the existing code style
4. **Run linting and type checking** (`yarn lint:fix && yarn type-check`)
5. **Commit your changes** (`git commit -m 'Add some amazing feature'`)
6. **Push to the branch** (`git push origin feature/amazing-feature`)
7. **Open a Pull Request**

### Code Style

- Follow the existing ESLint and Prettier configuration
- Use TypeScript for type safety
- Write meaningful commit messages
- Add comments for complex logic

### Testing

Before submitting a PR, ensure:

- ✅ All linting passes (`yarn lint`)
- ✅ Type checking passes (`yarn type-check`)
- ✅ Tests pass (`yarn test` and `yarn test:e2e`)
- ✅ Application builds successfully (`yarn build`)
- ✅ No console errors in development mode

## License

This project is private and proprietary. All rights reserved.

---

**Built with ❤️ for better diabetes management**
