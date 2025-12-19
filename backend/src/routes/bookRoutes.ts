import { Router } from 'express';
import { 
    getAllBooks, 
    addBook, 
    updateBook,    
    deleteBook,
    getBookById,
} from '../controllers/bookController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// Toutes les routes livres sont protégées
router.get('/livres', authenticateToken, getAllBooks);
router.get('/livres/:id', authenticateToken, getBookById);
router.post('/livres', authenticateToken, addBook);
router.put('/livres/:id', authenticateToken, updateBook);
router.delete('/livres/:id', authenticateToken, deleteBook);
console.log('🟢 Routes chargées :', router.stack.map(r => r.route?.path));

export default router;