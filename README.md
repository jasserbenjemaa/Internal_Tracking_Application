# Project Management Platform

An internal project-management web application for tracking projects, users,
assignments, tasks, time entries, performance sheets, and KPIs.

The application provides role-based views for unit managers, engagement
managers, and consultants, with project-specific Progress, ITS, and IQA
sheets.

## Features

- Role-based authentication and route protection
- Unit manager, engagement manager, and consultant dashboards
- Project creation and project history
- User and project-assignment management
- Task and time-entry tracking
- Editable Progress, ITS, and IQA sheets
- Personal sheet views
- KPI and delivery analytics
- PostgreSQL-backed audit events and idempotency keys
- Bootstrap recovery account for an empty database

## Tech Stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 16, React 19 |
| Language | TypeScript |
| Database | PostgreSQL |
| ORM | Prisma 7/8 |
| Authentication | JWT cookies with `jose` and `bcrypt` |
| Styling | Tailwind CSS 4 |
| UI components | shadcn/ui, Radix-compatible primitives |
| Tables | TanStack Table, Glide Data Grid |
| Charts | Recharts |
| Drag and drop | Hello Pangea DND |

## Project Structure

```text
app/                 Next.js routes, server actions, and generated Prisma client
components/          Shared dashboard, analytics, sheet, and UI components
context/             React application context
features/            Feature-level dialogs and forms
hooks/               Reusable React hooks
lib/                 Authentication, authorization, database, metrics, and utilities
prisma/              Prisma schema, migrations, and seed script
public/              Static images and branding assets
scripts/             Repository utilities
```

## Prerequisites

- Node.js 20 or newer
- npm
- PostgreSQL 14 or newer

## Environment Variables

Create `.env` in the project root:

```dotenv
DIRECT_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE"
JWT_SECRET="replace-with-a-long-random-secret"

# Optional: show demo-account shortcuts on the sign-in page
NEXT_PUBLIC_SHOW_DEMO_LOGINS="false"
```

`DIRECT_URL` is used by the application and Prisma for the PostgreSQL
connection. `JWT_SECRET` is used to sign and verify authentication cookies.
Generate a local secret with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Do not commit real environment values. The `.env*` files are ignored by Git.

## Installation

```powershell
npm install
```

## Database Setup

Apply the migrations:

```powershell
npm run prisma7:migrate
```

Generate the Prisma client:

```powershell
npm run prisma7:generate
```

To seed the database with sample projects, users, tasks, assignments, sheets,
and time entries:

```powershell
npx prisma db seed
```

The seed script clears existing application data before creating fixtures.
It is intended for development and test databases only.

When the database has no users, the application bootstrap automatically creates
a recovery unit-manager account:

- Email: `admin@company.com`
- Password: `0000`

Change this password immediately after the first sign-in. The regular seed
accounts share the password `password123` and include:

- `unit.manager.0@company.com`
- `engagement.manager.0@company.com`
- `consultant.0@company.com`

Set `NEXT_PUBLIC_SHOW_DEMO_LOGINS="true"` to expose these accounts as
one-click sign-in options.

## Running Locally

Start the development server:

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Generate Prisma and create a production build |
| `npm run start` | Start the built application |
| `npm run lint` | Run ESLint |
| `npm run prisma7:generate` | Generate the Prisma client |
| `npm run prisma7:migrate` | Create and apply a Prisma development migration |
| `npx prisma db seed` | Reset and seed fixture data |

## Production Build

Configure `DIRECT_URL` and `JWT_SECRET` in the deployment environment, apply
the migrations, then build and start the application:

```powershell
npx prisma7 migrate deploy
npm run build
npm run start
```

Use an HTTPS deployment, a strong secret, and production-specific database
credentials. Never enable demo logins or run the seed script in production.

## Development Notes

- The generated Prisma client is created under `app/generated/prisma/` and is
  ignored by Git.
- Route protection is handled by `proxy.ts`.
- Server mutations and database queries are primarily implemented in
  `app/actions/`.
- The seed script is destructive: it deletes users, projects, tasks, sheets,
  assignments, and time entries before inserting fixtures.
