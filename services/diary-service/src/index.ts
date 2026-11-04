import { createApp } from './app';
import { connectDb } from './db';

const PORT = Number(process.env.PORT || 4003);
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/diary_db';

connectDb(MONGO_URI)
  .then(() => {
    createApp().listen(PORT, () => console.log(`diary-service слушает порт ${PORT}`));
  })
  .catch((e) => {
    console.error('Нет подключения к MongoDB', e);
    process.exit(1);
  });
