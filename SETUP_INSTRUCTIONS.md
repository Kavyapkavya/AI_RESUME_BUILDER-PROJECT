# Setup Instructions for AI Career Compass

## Database Recommendation

**Recommended: Firebase Firestore** (Already configured in your project)
- ✅ Already integrated with Firebase Authentication
- ✅ Real-time updates
- ✅ Scalable and serverless
- ✅ Free tier available
- ✅ Works seamlessly with your existing Firestore rules

**Alternative: MongoDB** (Can be integrated alongside Firebase Auth)
- ✅ Flexible document structure
- ✅ Good for complex queries
- ⚠️ Requires separate authentication setup
- ⚠️ Need to run/manage MongoDB server or use MongoDB Atlas

## Step-by-Step Setup Guide

### 1. Firebase Setup (Recommended - Current Implementation)

#### Step 1.1: Create Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project" or select existing project
3. Follow the setup wizard

#### Step 1.2: Enable Authentication
1. In Firebase Console, go to **Authentication**
2. Click **Get Started**
3. Enable **Email/Password** sign-in method
4. Click **Save**

#### Step 1.3: Get Firebase Configuration
1. In Firebase Console, go to **Project Settings** (gear icon)
2. Scroll down to **Your apps** section
3. Click the **Web** icon (`</>`) to add a web app
4. Register your app (you can name it "AI Career Compass")
5. Copy the Firebase configuration object

#### Step 1.4: Set Environment Variables
1. Create a `.env.local` file in the root directory (`Final_ai_resume/.env.local`)
2. Add your Firebase configuration:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key_here
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

#### Step 1.5: Deploy Firestore Rules
1. Install Firebase CLI: `npm install -g firebase-tools`
2. Login: `firebase login`
3. Initialize: `firebase init firestore`
4. Deploy rules: `firebase deploy --only firestore:rules`

### 2. Running the Application

1. Install dependencies:
```bash
npm install
```

2. Start development server:
```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000)

### 3. Testing Authentication

1. Navigate to `/signup` to create an account
2. Fill in the form and submit
3. You'll be automatically signed in
4. Access `/dashboard` to see protected routes
5. Use the logout button in the sidebar to sign out

## MongoDB Integration (Optional Alternative)

If you want to use MongoDB instead of or alongside Firestore:

### Step 1: Install MongoDB Dependencies
```bash
npm install mongodb mongoose
```

### Step 2: Create MongoDB Connection File
Create `src/lib/mongodb.ts`:

```typescript
import { MongoClient } from 'mongodb';

if (!process.env.MONGODB_URI) {
  throw new Error('Please add your Mongo URI to .env.local');
}

const uri = process.env.MONGODB_URI;
const options = {};

let client: MongoClient;
let clientPromise: Promise<MongoClient>;

if (process.env.NODE_ENV === 'development') {
  // In development mode, use a global variable
  let globalWithMongo = global as typeof globalThis & {
    _mongoClientPromise?: Promise<MongoClient>;
  };

  if (!globalWithMongo._mongoClientPromise) {
    client = new MongoClient(uri, options);
    globalWithMongo._mongoClientPromise = client.connect();
  }
  clientPromise = globalWithMongo._mongoClientPromise;
} else {
  // In production mode, create a new client
  client = new MongoClient(uri, options);
  clientPromise = client.connect();
}

export default clientPromise;
```

### Step 3: Add MongoDB URI to Environment
Add to `.env.local`:
```env
MONGODB_URI=mongodb://localhost:27017/ai-resume
# Or for MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/ai-resume
```

### Step 4: Create API Routes for MongoDB
Example: `src/app/api/users/route.ts`:

```typescript
import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';

export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db('ai-resume');
    const users = await db.collection('users').find({}).toArray();
    return NextResponse.json(users);
  } catch (e) {
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}
```

## Project Structure

```
Final_ai_resume/
├── src/
│   ├── app/
│   │   ├── login/          # Login page
│   │   ├── signup/         # Signup page
│   │   ├── dashboard/      # Protected dashboard routes
│   │   └── layout.tsx      # Root layout with AuthProvider
│   ├── components/
│   │   └── auth/           # Authentication components
│   │       ├── login-form.tsx
│   │       ├── signup-form.tsx
│   │       └── protected-route.tsx
│   ├── contexts/
│   │   └── AuthContext.tsx # Authentication context
│   └── lib/
│       └── firebase.ts     # Firebase configuration
├── firestore.rules        # Firestore security rules
└── .env.local            # Environment variables (create this)
```

## Features Implemented

✅ **Authentication System**
- Email/Password sign up
- Email/Password sign in
- Protected routes
- User session management
- Automatic user document creation in Firestore

✅ **Database Integration**
- Firestore for user data
- Firestore rules for security
- User profile storage

✅ **UI Components**
- Login page (`/login`)
- Signup page (`/signup`)
- Protected dashboard
- User info in sidebar
- Logout functionality

## Next Steps

1. **Set up Firebase** following Step 1 above
2. **Add environment variables** to `.env.local`
3. **Test authentication** by creating an account
4. **Customize** user profile fields as needed
5. **Integrate MongoDB** (optional) if you prefer it over Firestore

## Troubleshooting

**Error: "Firebase Auth is not initialized"**
- Make sure you've added all environment variables to `.env.local`
- Restart your development server after adding env variables

**Error: "auth/email-already-in-use"**
- The email is already registered. Try signing in instead.

**Error: "auth/invalid-credential"**
- Wrong email or password. Check your credentials.

**Firestore Rules Error**
- Make sure you've deployed Firestore rules: `firebase deploy --only firestore:rules`

## Support

For Firebase issues: [Firebase Documentation](https://firebase.google.com/docs)
For MongoDB issues: [MongoDB Documentation](https://docs.mongodb.com/)

