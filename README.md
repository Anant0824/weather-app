# SkyCast Weather App
React + Vite + Tailwind (client), Express + Prisma + PostgreSQL (server). No Docker.

## Requirements
Node.js 20+, PostgreSQL (local, or a free hosted database), OpenWeatherMap API key (new keys can take a few hours to activate).

## Run locally
Terminal 1:

    cd server
    npm install
    copy .env.example .env      (macOS/Linux: cp .env.example .env)
    # edit .env: DATABASE_URL, JWT_SECRET, OPENWEATHER_API_KEY
    npm run db:push
    npm run dev

Terminal 2:

    cd client
    npm install
    copy .env.example .env      (macOS/Linux: cp .env.example .env)
    npm run dev

Open http://localhost:5173

## Deploy
Push this folder to a GitHub repository first.

**Render (database + backend)**
1. New > PostgreSQL. Copy its Internal Database URL.
2. New > Web Service from your repo. Root Directory: `server`. Keep database and service in the same region.
3. Build: `npm install && npm run db:generate && npm run db:push`. Start: `npm start`.
4. Environment: DATABASE_URL, JWT_SECRET, OPENWEATHER_API_KEY, CLIENT_URL (your Vercel URL). Do not set PORT.

**Vercel (frontend)**
1. Import the repo. Root Directory: `client`. Framework: Vite.
2. Environment: VITE_API_URL = your Render URL.
3. Deploy, then set CLIENT_URL on Render to the Vercel URL and redeploy.

Free tiers have limits (sleeping services, database expiry); check Render's current terms.

## Notes
- The trend chart uses snapshots stored by the app, one per city per day. `npm run snapshot` (in `server`) records today's for all saved cities.
- Weather responses are cached for 15 minutes; the card shows `live` or `cache`.
- Logout removes the token in the browser; tokens expire after 7 days.
