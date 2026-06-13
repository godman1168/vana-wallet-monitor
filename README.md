# Vana Wallet Monitor 🔗

Monitor your Vana blockchain wallets in real-time with automatic balance updates, Telegram notifications, and admin management.

## Features

- 📊 **Real-time Dashboard** - View all wallet balances at a glance
- 🔔 **Telegram Alerts** - Get notified when wallets have no TX for 1+ hour
- 📈 **Daily Reports** - Automated summary sent to Telegram
- 👤 **Admin Panel** - Add, edit, delete wallets with authentication
- 🌙 **Dark/Light Mode** - Theme switcher with system preference support
- 📱 **PWA Support** - Install as app on your phone
- 📥 **CSV Export** - Download wallet data
- ⏰ **Auto Sync** - Cron job updates balances every 5 minutes

## Tech Stack

- **Frontend**: Next.js 14 (App Router), TailwindCSS
- **Database**: Supabase (PostgreSQL)
- **Blockchain**: Vana RPC
- **Deployment**: Vercel
- **Notifications**: Telegram Bot

## Setup

### 1. Clone & Install

```bash
git clone https://github.com/godman1168/vana-wallet-monitor.git
cd vana-wallet-monitor
npm install
```

### 2. Setup Supabase

1. Go to [Supabase SQL Editor](https://supabase.com/dashboard)
2. Run the contents of `supabase-schema.sql`
3. This creates tables and inserts 30 default wallets

### 3. Configure Environment

Create `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
TELEGRAM_BOT_TOKEN=your-bot-token
TELEGRAM_CHAT_ID=your-chat-id
JWT_SECRET=your-jwt-secret          # Required — used to sign auth tokens
CRON_SECRET=your-cron-secret        # Required — protects the /api/cron endpoint
ADMIN_USERNAME=your-admin-username  # Defaults to 'administrator'
ADMIN_PASSWORD_HASH=your-bcrypt-hash # Required — generate with: npx bcryptjs hash 'YourPassword'
```

### 4. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 5. Deploy to Vercel

1. Push to GitHub
2. Import project to Vercel
3. Add environment variables
4. Deploy!

## Admin Access

- URL: `/admin`
- Set `ADMIN_USERNAME` and `ADMIN_PASSWORD_HASH` environment variables
- Generate the password hash: `node -e "console.log(require('bcryptjs').hashSync('YourPassword', 10))"`

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/wallets` | GET | List all wallets |
| `/api/wallets` | POST | Add wallet |
| `/api/wallets` | PUT | Update wallet |
| `/api/wallets` | DELETE | Delete wallet |
| `/api/sync` | GET | Sync all balances |
| `/api/cron` | GET | Cron endpoint |
| `/api/history` | GET | Balance history |
| `/api/auth` | POST | Login |

## License

MIT
