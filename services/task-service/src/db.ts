import mongoose from 'mongoose';

// Singleton: одно подключение к MongoDB на процесс
let connection: Promise<typeof mongoose> | null = null;

export function connectDb(uri: string): Promise<typeof mongoose> {
  if (!connection) {
    connection = mongoose.connect(uri);
  }
  return connection;
}
