import multer from 'multer';

// Use memory storage so we can upload the buffer to Cloudinary manually via stream or buffer upload.
const storage = multer.memoryStorage();

export const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit as per Java properties
  }
});
