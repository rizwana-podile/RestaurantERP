const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer = null;

const connectDB = async () => {
  try {
    const customUri = process.env.MONGODB_URI;
    if (customUri) {
      try {
        console.log('Connecting to provided MONGODB_URI...');
        const conn = await mongoose.connect(customUri, {
          serverSelectionTimeoutMS: 5000,
        });
        console.log(`MongoDB Connected (External): ${conn.connection.host}`);
        return conn;
      } catch (err) {
        console.warn('External MongoDB connection failed. Falling back to embedded MongoMemoryServer...', err.message);
      }
    }

    console.log('Starting embedded MongoMemoryServer...');
    mongoServer = await MongoMemoryServer.create({
      instance: { dbName: 'restaurant_erp' }
    });
    const uri = mongoServer.getUri();
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB Connected (Embedded Memory Server): ${uri}`);
    return conn;
  } catch (error) {
    console.error('Error connecting to MongoDB:', error.message);
    process.exit(1);
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  } catch (error) {
    console.error('Error disconnecting MongoDB:', error.message);
  }
};

module.exports = { connectDB, disconnectDB };