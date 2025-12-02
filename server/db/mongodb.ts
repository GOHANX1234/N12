import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error('Please define the MONGODB_URI environment variable');
}

let isConnected = false;

export async function connectDB() {
  if (isConnected) {
    return;
  }

  try {
    await mongoose.connect(MONGODB_URI!);
    isConnected = true;
    console.log('Connected to MongoDB Atlas');
    
    // Create default admin if not exists
    const Admin = mongoose.model('Admin');
    const existingAdmin = await Admin.findOne({ username: 'gohan' });
    if (!existingAdmin) {
      const bcrypt = await import('bcryptjs');
      const hashedPassword = await bcrypt.hash('joizubben', 10);
      await Admin.create({
        username: 'gohan',
        password: hashedPassword,
      });
      console.log('Default admin created (username: gohan, password: joizubben)');
    }
  } catch (error) {
    console.error('MongoDB connection error:', error);
    throw error;
  }
}

export { mongoose };
