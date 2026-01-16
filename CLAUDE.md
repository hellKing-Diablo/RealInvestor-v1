# RealInvestor - AI-Powered Retail Investor Dashboard

## Project Overview
A full-stack investment dashboard with live market data, crypto tracking, AI financial advisor, portfolio management, and tax calculations.

## Tech Stack
- **Frontend**: React 18 + Vite + TailwindCSS + Recharts
- **Backend**: Node.js + Express.js
- **Database**: Firebase (Firestore + Auth) - Currently running in demo mode
- **AI**: Google Gemini API (for financial advisor)
- **Market Data**: Yahoo Finance API (live stock prices)
- **Crypto Data**: CoinGecko API (live crypto prices)

## Project Structure
```
realInvestor/
├── client/          # React frontend (Vite)
│   └── src/
│       ├── components/   # Reusable components
│       ├── pages/        # Page components (Dashboard, Market, Crypto, etc.)
│       ├── services/     # API service functions
│       ├── context/      # Auth context
│       └── config/       # Firebase config
├── server/          # Express backend
│   └── src/
│       ├── routes/       # API routes (market, crypto, portfolio, advisor, tax)
│       ├── services/     # External API integrations
│       └── middleware/   # Auth middleware
```

## How to Run
```bash
# From root directory - starts both client and server
npm run dev
```
- Frontend runs on: http://localhost:5173
- Backend runs on: http://localhost:5000

## Key Features
1. **Live Stock Market** - Real-time prices with 10-second auto-refresh
2. **Live Crypto Market** - Top 20 cryptos with 15-second auto-refresh
3. **Portfolio Management** - Track holdings and performance
4. **AI Advisor** - Gemini-powered financial advice chat
5. **Tax Center** - Capital gains calculations

## Demo Mode
App runs in demo mode without Firebase credentials. To enable full functionality:
- Add real Firebase credentials to `server/.env` and `client/.env`
- Add Gemini API key to `server/.env`

## API Keys in Use
- Alpha Vantage: PKRYFYW44FNOF010 (in server/.env, but using Yahoo Finance instead)
- CoinGecko: No key required (free tier)

## Common Commands
```bash
npm run dev          # Start both client and server
npm run client       # Start only frontend
npm run server       # Start only backend
```
