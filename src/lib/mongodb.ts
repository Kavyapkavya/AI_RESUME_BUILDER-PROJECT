import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/ai_resume';

const options = {};

let client: MongoClient;
let clientPromise: Promise<MongoClient>;

function createClientPromise() {
  if (!uri) {
    throw new Error('Please add your Mongo URI to .env.local');
  }

  console.log('🔌 Connecting to MongoDB:', uri.replace(/\/\/.*@/, '//***@')); // Hide credentials in logs

  if (process.env.NODE_ENV === 'development') {
    // In development mode, use a global variable so that the value
    // is preserved across module reloads caused by HMR (Hot Module Replacement).
    let globalWithMongo = global as typeof globalThis & {
      _mongoClientPromise?: Promise<MongoClient>;
    };

    if (!globalWithMongo._mongoClientPromise) {
      client = new MongoClient(uri, options);
      globalWithMongo._mongoClientPromise = client.connect().then((connectedClient) => {
        console.log('✅ MongoDB connected successfully');
        return connectedClient;
      }).catch((error) => {
        console.error('❌ MongoDB connection failed:', error.message);
        throw error;
      });
    }
    return globalWithMongo._mongoClientPromise;
  } else {
    // In production mode, it's best to not use a global variable.
    client = new MongoClient(uri, options);
    return client.connect().then((connectedClient) => {
      console.log('✅ MongoDB connected successfully');
      return connectedClient;
    }).catch((error) => {
      console.error('❌ MongoDB connection failed:', error.message);
      throw error;
    });
  }
}

// Create promise lazily to avoid errors during module initialization
try {
  clientPromise = createClientPromise();
} catch (error) {
  // If initialization fails, create a rejected promise that will be handled later
  clientPromise = Promise.reject(error);
}

// Export a module-scoped MongoClient promise. By doing this in a
// separate module, the client can be shared across functions.
export default clientPromise;

