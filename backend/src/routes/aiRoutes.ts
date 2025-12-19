import express from 'express';
import { AIController } from '../controllers/aiController';
import { authenticateToken } from '../middleware/auth'; 

const router = express.Router();

// Toutes les routes AI nécessitent une authentification
router.post('/summary/:bookId', authenticateToken, AIController.generateSummary);
router.get('/recommendations', authenticateToken, AIController.getRecommendations);

export default router;