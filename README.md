# Expense Tracker App

A modern expense tracking application built with Expo and React Native, featuring AI-powered receipt scanning using Google Cloud Vision AI.

## Features

- 📱 Cross-platform mobile app (iOS, Android, Web)
- 📸 AI-powered receipt scanning with Google Cloud Vision AI
- 💰 Multi-currency support (USD, VND)
- 📊 Analytics and spending insights
- 🌙 Dark/Light theme support
- 🌍 Multi-language support (English, Vietnamese)
- 🔐 User authentication
- ☁️ Cloud-based OCR processing via Supabase Edge Functions

## Tech Stack

- **Frontend**: Expo SDK 53, React Native, TypeScript
- **Backend**: Supabase Edge Functions
- **OCR**: Google Cloud Vision AI
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Charts**: React Native Chart Kit
- **Icons**: Lucide React Native

## Setup Instructions

### 1. Prerequisites

- Node.js 18+ and npm
- Expo CLI: `npm install -g @expo/cli`
- Supabase account
- Google Cloud Platform account with Vision AI enabled

### 2. Environment Configuration

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Fill in your environment variables:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   GOOGLE_CLOUD_VISION_API_KEY=your_google_cloud_vision_api_key
   ```

### 3. Supabase Setup

1. Create a new Supabase project
2. Deploy the Edge Function:
   ```bash
   supabase functions deploy ocr-receipt
   ```
3. Set the Google Cloud Vision API key as a secret:
   ```bash
   supabase secrets set GOOGLE_CLOUD_VISION_API_KEY=your_api_key
   ```

### 4. Google Cloud Vision AI Setup

1. Create a Google Cloud Platform project
2. Enable the Vision AI API
3. Create a service account and download the API key
4. Add the API key to your Supabase secrets

### 5. Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

## OCR Integration

The app uses Google Cloud Vision AI for accurate receipt text recognition:

- **High Accuracy**: Advanced ML models for text detection
- **Multi-language**: Supports English and Vietnamese receipts
- **Structured Data**: Extracts merchant names, amounts, items, and dates
- **Cloud Processing**: Secure server-side processing via Supabase Edge Functions

### How it Works

1. User captures/selects receipt image
2. Image is sent to Supabase Edge Function
3. Edge Function calls Google Cloud Vision AI
4. OCR results are parsed and structured
5. User can review and edit before saving

## Project Structure

```
├── app/                    # Expo Router pages
│   ├── (tabs)/            # Tab navigation screens
│   ├── auth.tsx           # Authentication screen
│   └── _layout.tsx        # Root layout
├── components/            # Reusable components
│   └── ReceiptScanner.tsx # OCR scanner component
├── contexts/              # React contexts
│   ├── AuthContext.tsx    # Authentication state
│   ├── ExpenseContext.tsx # Expense management
│   ├── ThemeContext.tsx   # Theme management
│   └── LanguageContext.tsx # Internationalization
├── supabase/              # Supabase configuration
│   └── functions/         # Edge Functions
│       └── ocr-receipt/   # OCR processing function
└── types/                 # TypeScript definitions
```

## Key Features

### Receipt Scanning
- Camera integration for live scanning
- Image upload from gallery
- Real-time OCR processing
- Manual editing capabilities
- Multi-currency detection

### Expense Management
- Categorized expenses
- Priority labeling (Must-have, Nice-to-have, Unnecessary)
- Search and filtering
- Bulk operations

### Analytics
- Spending by category
- Priority-based insights
- Monthly trends
- Visual charts and graphs

### User Experience
- Intuitive tab navigation
- Responsive design
- Offline capability
- Fast performance

## Development

### Running the App

```bash
# Start development server
npm run dev

# Build for web
npm run build:web

# Lint code
npm run lint
```

### Platform Support

- **iOS**: Full native functionality
- **Android**: Full native functionality  
- **Web**: OCR via image upload (camera not available)

## Deployment

### Mobile App Stores

The app is ready for deployment to:
- Apple App Store (iOS)
- Google Play Store (Android)

### Web Deployment

Can be deployed to any static hosting service:
- Vercel
- Netlify
- AWS S3 + CloudFront

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details