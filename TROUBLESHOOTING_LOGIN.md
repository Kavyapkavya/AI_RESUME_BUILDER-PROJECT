# 🔧 Troubleshooting Login Error

## Problem
Getting "Invalid email or password" error even though data exists in MongoDB.

## Quick Fix Steps

### Step 1: Check What's in Your Database

Visit this URL in your browser (while your server is running):
```
http://localhost:3000/api/auth/view-data
```

This will show you:
- All users in the `login` collection
- Their email addresses
- Whether they have passwords
- Document structure

### Step 2: Check Server Console Logs

When you try to login, check your terminal/console. You should see:
- `📊 Total users in collection: X`
- `📋 All users in database: [...]`
- `🔍 Searching for user with email: ...`

This will tell you:
- If the user exists
- What email format is stored
- If password field exists

### Step 3: Common Issues & Solutions

#### Issue 1: Document Created Manually
If you created the document manually in MongoDB Compass, it might not have:
- A properly hashed password (bcrypt)
- Correct field names

**Solution:** Delete the old document and sign up again through the app.

#### Issue 2: Email Case Mismatch
The email might be stored with different casing.

**Solution:** The code now handles this automatically, but make sure you're using the exact email.

#### Issue 3: Password Not Hashed
If the password was stored as plain text, it won't work with bcrypt comparison.

**Solution:** Delete the document and sign up again (passwords are automatically hashed during signup).

## How to Fix

### Option 1: Delete and Re-signup (Recommended)

1. Open MongoDB Compass
2. Go to `ai_resume` database → `login` collection
3. Delete the existing document
4. Go to your app: `http://localhost:3000/signup`
5. Create a new account
6. Try logging in

### Option 2: Check Document Structure

1. In MongoDB Compass, click on the document in `login` collection
2. Verify it has these fields:
   - `email` (string)
   - `displayName` (string)
   - `password` (string, should start with `$2a$10$` if hashed)
   - `createdAt` (date)
   - `updatedAt` (date)

3. If fields are missing or different, delete and re-signup.

## Testing

1. **View Database Contents:**
   ```
   http://localhost:3000/api/auth/view-data
   ```

2. **Check Debug Info:**
   ```
   http://localhost:3000/api/auth/debug
   ```

3. **Sign Up New User:**
   - Go to `/signup`
   - Fill the form
   - Check terminal for: `✅ User inserted successfully`

4. **Verify in MongoDB Compass:**
   - Should see new document in `login` collection
   - Password should be a long hash starting with `$2a$10$`

5. **Login:**
   - Use the exact email and password you signed up with
   - Check terminal logs for detailed information

## Expected Document Structure

When you sign up, the document should look like this:

```json
{
  "_id": ObjectId("..."),
  "email": "user@example.com",
  "displayName": "John Doe",
  "password": "$2a$10$abcdefghijklmnopqrstuvwxyz...",
  "createdAt": ISODate("2024-01-01T00:00:00.000Z"),
  "updatedAt": ISODate("2024-01-01T00:00:00.000Z")
}
```

**Important:** The password MUST be hashed with bcrypt (starts with `$2a$10$`). Plain text passwords won't work.

## Still Not Working?

1. Check terminal logs when logging in
2. Visit `/api/auth/view-data` to see what's stored
3. Make sure MongoDB is running
4. Restart your development server
5. Clear browser cookies and try again

---

**Quick Test:** Delete the existing document in MongoDB Compass and sign up fresh through the app. This ensures the document has the correct structure.

