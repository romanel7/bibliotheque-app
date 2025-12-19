import { Router } from 'express';
import { 
    getUserProfile, 
    updateUserProfile, 
    updatePassword,
    deleteAccount 
} from '../controllers/userController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// Toutes les routes nécessitent l'authentification
router.get('/profile', authenticateToken, getUserProfile);
router.put('/profile', authenticateToken, updateUserProfile);
router.put('/profile/password', authenticateToken, updatePassword);
router.delete('/profile', authenticateToken, deleteAccount);

export default router;