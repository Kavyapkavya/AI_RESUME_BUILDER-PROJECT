import clientPromise from './mongodb';

export async function getDatabase() {
  try {
    const client = await clientPromise;
    return client.db('ai_resume');
  } catch (error: any) {
    console.error('Database connection error:', error);
    throw new Error('Failed to connect to database. Please check your MongoDB connection.');
  }
}

export async function getUsersCollection() {
  try {
    const db = await getDatabase();
    return db.collection('login');
  } catch (error: any) {
    console.error('Failed to get login collection:', error);
    throw error;
  }
}

export async function getResumesCollection() {
  try {
    const db = await getDatabase();
    return db.collection('resumes');
  } catch (error: any) {
    console.error('Failed to get resumes collection:', error);
    throw error;
  }
}

