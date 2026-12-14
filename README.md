# RAW IS WAR — Professional Wrestling History & Rivalry Archive

Domain: `rawiswar.com`  
Stack: **PERN** (PostgreSQL, Express.js, React + Vite, Node.js)

## Project Structure

- `/client` — Independent React 18 + Vite + Tailwind CSS + Framer Motion + Axios + Lucide React frontend
- `/server` — Independent Node.js + Express + `pg` + JWT + `bcrypt` + `express-validator` + Helmet + CORS backend REST API

## Database Setup (PostgreSQL)

1. Ensure PostgreSQL is running on `localhost:5432` with database `raw-is-war`.
2. Configure `server/.env` (see `server/.env.example`).
3. Run migrations and seed data:

```bash
cd server
npm install
npm run migrate
npm run seed
```

## Running Locally

### Backend API
```bash
cd server
npm run dev
# Listening on http://localhost:5000
```

### Frontend Client
```bash
cd client
npm install
npm run dev
# Listening on http://localhost:5173
```

## Admin Authentication
- Configure administrator accounts securely via database records or environment variables in `server/.env` (never hardcode passwords in documentation or source files).
- **Portal URL:** `/admin/login`

## Production Deployment (Vercel + Cloud PostgreSQL)

The frontend (`/client`) and backend (`/server`) are separate applications; PostgreSQL on `localhost:5432` cannot be reached from Vercel.

1. **Host PostgreSQL online** (e.g., Neon, Supabase, Railway, or Render) and run migrations + seed against it using `DATABASE_URL`:
   ```bash
   cd server
   DATABASE_URL="postgresql://..." npm run db:setup
   ```
2. **Deploy Backend (`/server`) on Vercel** (Root Directory: `server`) with Environment Variables:
   - `NODE_ENV=production`
   - `DATABASE_URL=<your-cloud-postgres-url>`
   - `JWT_SECRET=<32+-char-random-secret>`
   - `CORS_ORIGIN=https://raw-is-war-fe.vercel.app`
3. **Configure Frontend (`/client`) on Vercel** (`raw-is-war-fe`):
   - Set Environment Variable `VITE_API_BASE_URL=https://<your-backend-project>.vercel.app/api`
   - Redeploy so Vite bundles the production API URL (`client/vercel.json` handles React Router SPA rewrites).
