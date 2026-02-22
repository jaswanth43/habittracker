# 🔥 StreakForge – Gamified Daily Goal & Streak Tracking Web App

A beautiful, production-ready web application for tracking daily goals with powerful gamification mechanics including streaks, badges, celebrations, and social features.

## ✨ Features

- **🔐 Google Authentication** – One-click sign-in via Firebase Auth
- **🎯 Goal Tracking** – Create and track daily goals with custom URLs
- **🔥 Streak System** – Build and maintain daily streaks with visual counters
- **🧊 Freeze Mechanic** – Earn freeze days every 7 consecutive days
- **🏆 Badge Achievements** – 11 badges to unlock through consistency
- **🎉 Celebrations** – Confetti, animations, quotes on goal completion
- **📅 Calendar Heatmap** – Color-coded monthly activity view
- **👥 Friends System** – Add friends, compare streaks, leaderboard
- **📱 WhatsApp Reminders** – Twilio-powered reminders at 7AM/7PM IST
- **🌓 Dark/Light Mode** – Premium UI with glassmorphism design
- **📱 Fully Responsive** – Mobile-first with laptop optimization

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Firebase CLI (`npm install -g firebase-tools`)
- A Firebase project with Firestore, Authentication (Google), and Cloud Functions enabled

### 1. Clone & Install
```bash
cd daliyhabittracker
npm install
```

### 2. Firebase Setup
1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable **Authentication** → Google sign-in provider
3. Enable **Cloud Firestore** database
4. Copy your web app config from Project Settings

### 3. Environment Variables
```bash
cp .env.example .env
```
Edit `.env` with your Firebase credentials:
```
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### 4. Run Locally
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173)

### 5. Deploy Cloud Functions
```bash
cd functions
npm install
cd ..
firebase deploy --only functions
```

### 6. Deploy to Firebase Hosting
```bash
npm run build
firebase deploy --only hosting
```

## 📁 Project Structure

```
├── src/
│   ├── components/        # Reusable UI components
│   │   ├── Auth/          # ProtectedRoute
│   │   ├── Badges/        # BadgeDisplay
│   │   ├── Calendar/      # CalendarGrid
│   │   ├── Celebration/   # CelebrationOverlay (confetti + quotes)
│   │   ├── Dashboard/     # AnimatedCounter, StatsCard
│   │   ├── Goals/         # CreateGoalModal
│   │   └── Layout/        # Navbar, Sidebar
│   ├── contexts/          # AuthContext, ThemeContext
│   ├── pages/             # Route pages (Dashboard, Goals, Calendar, etc.)
│   ├── services/          # Firebase service layer
│   │   ├── firebase.js    # Firebase initialization
│   │   ├── goalService.js # Goal CRUD + streak logic
│   │   ├── badgeService.js# Badge definitions + evaluation
│   │   ├── friendService.js# Friend request system
│   │   └── quoteService.js# Motivational quotes
│   ├── styles/            # Design system (CSS variables, animations)
│   ├── App.jsx            # Root component + routing
│   └── main.jsx           # Entry point
├── functions/             # Firebase Cloud Functions
│   └── index.js           # Streak eval, badge eval, WhatsApp reminders
├── firestore.rules        # Security rules
├── firebase.json          # Firebase config
└── .env.example           # Environment template
```

## 🎮 Streak Rules

| Scenario | Result |
|----------|--------|
| Complete goal today | streak + 1 |
| Miss a day (no freeze) | streak resets to 0 |
| Miss a day (freeze available) | freeze used, streak preserved |
| Every 7 consecutive days | earn 1 freeze |
| Highest streak | permanently stored |

## 📲 WhatsApp Reminders (Twilio)

Set Twilio credentials as environment variables in Cloud Functions:
```bash
firebase functions:secrets:set TWILIO_ACCOUNT_SID
firebase functions:secrets:set TWILIO_AUTH_TOKEN
firebase functions:secrets:set TWILIO_WHATSAPP_FROM
```

Reminders are sent at **7:00 AM IST** and **7:00 PM IST** for incomplete goals (max 3/day).

## 🛠 Tech Stack

- **Frontend**: React 19 + Vite
- **Styling**: Vanilla CSS with custom properties
- **Animations**: Framer Motion + Canvas Confetti
- **Backend**: Firebase (Auth, Firestore, Cloud Functions)
- **Notifications**: Twilio WhatsApp API
- **Icons**: React Icons (Feather + Bootstrap)
- **Dates**: date-fns

## 📄 License

MIT © StreakForge
"# habittracker" 
