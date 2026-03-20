# Environment Setup Instructions

## Create .env.local File

**IMPORTANT:** You must create a `.env.local` file in the root directory (`Final_ai_resume/.env.local`)

### Steps:

1. Navigate to the `Final_ai_resume` folder
2. Create a new file named `.env.local` (note the dot at the beginning)
3. Add the following content:

```env
MONGODB_URI=mongodb://localhost:27017/ai_resume
JWT_SECRET=your-secret-key-change-this-in-production
```

### File Location:
```
Final_ai_resume/
  ├── .env.local          ← Create this file here
  ├── package.json
  ├── src/
  └── ...
```

### Important Notes:

1. **MONGODB_URI**: This is your MongoDB connection string
   - Default: `mongodb://localhost:27017/ai_resume`
   - Make sure MongoDB is running on your system

2. **JWT_SECRET**: Change this to a random string for production
   - Example: `JWT_SECRET=my-super-secret-key-12345`
   - You can generate one using: `openssl rand -base64 32`

3. **After creating the file:**
   - Restart your development server (`npm run dev`)
   - The server needs to be restarted to load environment variables

### Verify Setup:

After creating `.env.local` and restarting the server, you should be able to:
- Sign up new users at `/signup`
- Sign in at `/login`
- All data will be stored in MongoDB

### Troubleshooting:

**Error: "Database not configured"**
- Make sure `.env.local` exists in the root directory
- Check that `MONGODB_URI` is set correctly
- Restart the development server

**Error: "Cannot connect to database"**
- Make sure MongoDB is running
- Check the connection string is correct
- Verify MongoDB is accessible on `localhost:27017`

