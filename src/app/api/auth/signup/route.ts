import { NextRequest, NextResponse } from 'next/server';
import { getUsersCollection } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { ObjectId } from 'mongodb';

export async function POST(request: NextRequest) {
  try {
    // Check MongoDB connection first
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured. Please set MONGODB_URI in .env.local' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { email, password, displayName } = body;

    // Validation
    if (!email || !password || !displayName) {
      return NextResponse.json(
        { error: 'Email, password, and display name are required' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    const usersCollection = await getUsersCollection();
    console.log('✅ Connected to login collection');

    // Check if user already exists
    const existingUser = await usersCollection.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      console.log('❌ User already exists:', email.toLowerCase());
      return NextResponse.json(
        { error: 'Email already in use' },
        { status: 400 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const newUser = {
      email: email.toLowerCase(),
      displayName,
      password: hashedPassword,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    console.log('📝 Inserting user into login collection:', {
      email: newUser.email,
      displayName: newUser.displayName,
      hasPassword: !!newUser.password,
      passwordHashLength: newUser.password.length
    });

    const result = await usersCollection.insertOne(newUser);
    
    console.log('✅ User inserted successfully:', {
      insertedId: result.insertedId.toString(),
      acknowledged: result.acknowledged
    });

    // Verify the user was actually saved
    const verifyUser = await usersCollection.findOne({ _id: result.insertedId });
    if (verifyUser) {
      console.log('✅ User verification: Found in database');
      console.log('📋 User details:', {
        email: verifyUser.email,
        displayName: verifyUser.displayName,
        hasPassword: !!verifyUser.password
      });
    } else {
      console.error('❌ User verification failed: User not found after insertion!');
    }

    // Return user without password
    const userIdStr = result.insertedId instanceof ObjectId 
      ? result.insertedId.toString() 
      : String(result.insertedId);
    const user = {
      _id: userIdStr,
      email: newUser.email,
      displayName: newUser.displayName,
      createdAt: newUser.createdAt,
      updatedAt: newUser.updatedAt,
    };

    return NextResponse.json(
      { user, message: 'User created successfully' },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Signup error:', error);
    
    // Handle MongoDB connection errors
    if (error.message?.includes('ECONNREFUSED') || error.message?.includes('connect')) {
      return NextResponse.json(
        { error: 'Cannot connect to database. Please ensure MongoDB is running.' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: error.message || 'Failed to create account' },
      { status: 500 }
    );
  }
}

