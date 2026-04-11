# Novellia Pets

A mobile pet health records app built with Expo and React Native. Track your pet's medical history, check symptoms, get breed-specific health alerts, and share health summaries.

## Setup

Prerequisites: Node.js 18+ and npm/yarn installed.

```bash
# Install dependencies
npm install

# Start the development server
npx expo start
```

Scan the QR code with Expo Go (iOS/Android) or press `i` for iOS simulator / `a` for Android emulator.

## Features

### Core
- **User accounts** — Local email/password auth with security question recovery
- **Pet management** — Add, view, edit, and delete pets with photos
- **Medical records** — Track vaccines, allergies, and medications for each pet
- **Pet profiles** — Detailed view with all medical history in tabbed layout

### Extra Credit
- **Symptom checker** — Step-by-step wizard that assesses symptom urgency with actionable guidance
- **Breed health alerts** — Breed-specific genetic predispositions and recommended screenings
- **Shareable health summary** — Generate and share a PDF health report via native share sheet

### Mobile Features
- Camera and photo library for pet profile pictures
- Native date pickers for birthdays and vaccine dates
- Local push notifications for vaccination reminders
- Persistent local storage with SQLite
- Pull to refresh on pet list
- Native share sheet for health summary PDF

## Tech Stack

- Expo SDK 52+ with Expo Router
- TypeScript
- expo-sqlite for local database
- expo-image-picker for camera/gallery
- expo-notifications for push reminders
- expo-print + expo-sharing for PDF export
- expo-crypto + expo-secure-store for auth

## Project Structure

```
app/             # Expo Router screens and layouts
src/
  theme.ts       # Design tokens (colors, typography, spacing)
  types.ts       # TypeScript interfaces
  db/            # SQLite database operations
  context/       # React context providers
  components/    # Reusable UI components
  data/          # Static data (breed risks, symptom definitions)
  utils/         # Utility functions (auth, dates, notifications, share)
__tests__/       # Unit tests
```

## Running Tests

```bash
npm test
```

## Data Model

- **Users** — email, hashed password, security question/answer
- **Pets** — name, animal type (dog/cat/bird/monkey), breed, DOB, photo
- **Vaccines** — name, date administered
- **Allergies** — name, severity (mild/severe), reactions
- **Medications** — name, dosage, instructions

All data is stored locally on the device using SQLite. No backend server required.

## Important Notes

**Beta version** — Do not use personal or sensitive passwords. Data is stored locally only and will be lost if the app is uninstalled.
