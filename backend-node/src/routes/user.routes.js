import express from 'express';
import { getUserProfile, updateProfile } from '../controllers/user.controller.js';
import { verifyToken } from '../middlewares/auth.js';

const router = express.Router();

router.get('/:username', getUserProfile);
router.put('/profile', verifyToken, updateProfile);

export default router;
