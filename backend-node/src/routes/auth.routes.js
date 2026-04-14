import express from 'express';
import { register, authenticate, verifyEmail } from '../controllers/auth.controller.js';

const router = express.Router();

router.post('/register', register);
router.post('/authenticate', authenticate);
router.get('/verify', verifyEmail);

export default router;
