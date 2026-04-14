import express from 'express';
import { createArtwork, getArtworkFeed, getArtistPortfolio } from '../controllers/artwork.controller.js';
import { verifyToken } from '../middlewares/auth.js';
import { upload } from '../middlewares/upload.js';

const router = express.Router();

// Spring Boot accepts image and artwork parts identically. Multer needs an explicit fields declaration.
router.post('/', verifyToken, upload.fields([{ name: 'image', maxCount: 1 }, { name: 'artwork', maxCount: 1 }]), createArtwork);
router.get('/feed', getArtworkFeed);
router.get('/artist/:username', getArtistPortfolio);

export default router;
