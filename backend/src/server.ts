import express from 'express';
import cors from 'cors';
import db from './config/database.js';
import authRoutes from './routes/authRoutes.js';
import bookRoutes from './routes/bookRoutes.js';

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Route de test
app.get('/', (req, res) => {
    res.json({ 
        message: 'API Bibliothèque avec authentification',
        version: '2.0',
        endpoints: {
            auth: {
                register: 'POST /api/register',
                login: 'POST /api/login',
                profile: 'GET /api/profile'
            },
            books: {
                list: 'GET /api/livres',
                add: 'POST /api/livres',
                delete: 'DELETE /api/livres/:id'
            }
        }
    });
});

// Routes
app.use('/api', authRoutes);
app.use('/api', bookRoutes);

// Démarrer le serveur
app.listen(PORT, () => {
    console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`);
    console.log('📚 API Bibliothèque avec authentification active');
    console.log('🔐 Routes protégées : /api/livres, /api/profile');
    console.log('🔓 Routes publiques : /api/register, /api/login');
});

// Fermer la bdd
process.on('SIGINT', () => {
    console.log('\n👋 Fermeture du serveur...');
    db.close();
    process.exit(0);
});