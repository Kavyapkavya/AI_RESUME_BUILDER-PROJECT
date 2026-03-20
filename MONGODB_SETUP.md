# MongoDB Setup Guide

## ✅ Firebase Removed - MongoDB Integrated

All Firebase dependencies have been removed and replaced with MongoDB. Your login and signup pages remain unchanged, but now all data is stored in MongoDB.

## Quick Setup

### 1. Install MongoDB (if not already installed)

**Windows:**
1. Download MongoDB Community Server from [mongodb.com/download](https://www.mongodb.com/try/download/community)
2. Install MongoDB
3. MongoDB will start automatically as a Windows service

**Or use MongoDB via Docker:**
```bash
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

### 2. Install Dependencies

```bash
npm install mongodb bcryptjs jsonwebtoken @types/bcryptjs @types/jsonwebtoken
```

### 3. Create Environment File

Create a `.env.local` file in the root directory with:

```env
MONGODB_URI=mongodb://localhost:27017/ai_resume
JWT_SECRET=your-secret-key-change-this-in-production
```

**Important:** Change `JWT_SECRET` to a random string for production!

### 4. Start MongoDB

Make sure MongoDB is running on your system:
- Windows: Check Services (should be running automatically)
- Linux/Mac: `sudo systemctl start mongod` or `brew services start mongodb-community`

### 5. Start Your Application

```bash
npm run dev
```

## What Changed

✅ **Removed:**
- Firebase SDK
- Firestore database
- Firebase Authentication
- All Firebase configuration files

✅ **Added:**
- MongoDB connection (`src/lib/mongodb.ts`)
- MongoDB database utilities (`src/lib/db.ts`)
- JWT-based authentication
- API routes for signup/login/logout
- Password hashing with bcrypt

✅ **Kept (Unchanged):**
- Login page (`/login`)
- Signup page (`/signup`)
- All UI components
- Dashboard layout
- Protected routes

## Database Structure

Your MongoDB database `ai_resume` will have:

**Collection: `users`**
```json
{
  "_id": ObjectId("..."),
  "email": "user@example.com",
  "displayName": "John Doe",
  "password": "$2a$10$...", // Hashed password
  "createdAt": ISODate("..."),
  "updatedAt": ISODate("...")
}
```

## API Endpoints

- `POST /api/auth/signup` - Create new user
- `POST /api/auth/login` - Sign in user
- `POST /api/auth/logout` - Sign out user
- `GET /api/auth/me` - Get current user

## Testing

1. Start MongoDB
2. Start your app: `npm run dev`
3. Visit `http://localhost:3000/signup`
4. Create an account
5. You'll be automatically logged in
6. Check MongoDB: Your user should be in the `users` collection

## Troubleshooting

**Error: "MongoServerError: connect ECONNREFUSED"**
- MongoDB is not running. Start MongoDB service.

**Error: "Please add your Mongo URI to .env.local"**
- Create `.env.local` file with `MONGODB_URI=mongodb://localhost:27017/ai_resume`

**Error: "Cannot find module 'mongodb'"**
- Run `npm install mongodb bcryptjs jsonwebtoken @types/bcryptjs @types/jsonwebtoken`

## Next Steps

All your user data, resumes, and other data will now be stored in MongoDB. The authentication system works exactly the same from the user's perspective, but now uses MongoDB instead of Firebase.

