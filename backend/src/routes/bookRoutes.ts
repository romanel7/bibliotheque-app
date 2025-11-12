import { Router } from 'express';
import { getAllBooks, addBook, deleteBook } from '../controllers/bookController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// Toutes les routes livres sont protégées
router.get('/livres', authenticateToken, getAllBooks);
router.post('/livres', authenticateToken, addBook);
router.delete('/livres/:id', authenticateToken, deleteBook);

export default router;