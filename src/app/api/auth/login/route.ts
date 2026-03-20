import { NextRequest, NextResponse } from 'next/server';
import { getUsersCollection } from '@/lib/db';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this-in-production';

// Escape regex input
function escapeRegExp(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function POST(request: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured. Please set MONGODB_URI in .env.local' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    const usersCollection = await getUsersCollection();
    console.log("🔍 Searching user (case-insensitive):", email);

    // Case-insensitive exact match
    const user = await usersCollection.findOne({
      email: { $regex: new RegExp(`^${escapeRegExp(email)}$`, "i") }
    });

    if (!user) {
      console.log("❌ No user found with email:", email);
      return NextResponse.json(
        { error: "Invalid email or password. Please check your credentials or sign up first." },
        { status: 401 }
      );
    }

    console.log("✅ User found:", user.email);

    if (!user.password) {
      return NextResponse.json(
        { error: "Account error. Missing password. Please sign up again." },
        { status: 500 }
      );
    }

    console.log("🔐 Verifying password...");
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    console.log("✅ Password verified");

    const userId = user._id instanceof ObjectId ? user._id.toString() : String(user._id);

    const token = jwt.sign(
      { userId, email: user.email },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    const userWithoutPassword = {
      _id: userId,
      email: user.email,
      displayName: user.displayName,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    const response = NextResponse.json(
      { user: userWithoutPassword, message: "Login successful" },
      { status: 200 }
    );

    response.cookies.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;

  } catch (error: any) {
    console.error("Login error:", error);

    if (error.message?.includes("ECONNREFUSED") || error.message?.includes("connect")) {
      return NextResponse.json(
        { error: "Cannot connect to database. Ensure MongoDB is running." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: error.message || "Failed to login" },
      { status: 500 }
    );
  }
}
