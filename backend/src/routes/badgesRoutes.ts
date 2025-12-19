import express from 'express';
import { BadgesController } from '../controllers/badgesController';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();

router.get('/', authenticateToken, BadgesController.getBadges);

export default router;