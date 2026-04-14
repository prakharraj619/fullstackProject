import express from 'express';
import {
  toggleFollow, checkFollowStatus,
  toggleSaveArtwork, checkSavedStatus,
  getSavedArtworks, getArtistActivities
} from '../controllers/interaction.controller.js';
import { verifyToken } from '../middlewares/auth.js';

const router = express.Router();

// The Java endpoints universally expect @AuthenticationPrincipal User user
router.post('/follow/:username', verifyToken, toggleFollow);
router.get('/follow/:username/status', verifyToken, checkFollowStatus);

router.post('/save/:artworkId', verifyToken, toggleSaveArtwork);
router.get('/save/:artworkId/status', verifyToken, checkSavedStatus);

router.get('/saved', verifyToken, getSavedArtworks);
router.get('/activities', verifyToken, getArtistActivities);

export default router;
