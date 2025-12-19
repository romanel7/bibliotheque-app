import dotenv from 'dotenv';
dotenv.config();
import badgesRoutes from './routes/badgesRoutes';

console.log('Gemini API Key chargée:', process.env.GEMINI_API_KEY ? 'OUI' : 'NON');

import express from 'express';
import cors from 'cors';
import './config/setup-database.js'; 
import db from './config/database.js';
import authRoutes from './routes/authRoutes.js';
import bookRoutes from './routes/bookRoutes.js';
import aiRoutes from './routes/aiRoutes';
import userRoutes from './routes/userRoutes.js'; 

const app = express();
const PORT = 3000;


app.use(cors());
app.use(express.json());

// ===============================================
// ROUTES
// ===============================================
// Routes statiques
app.use('/badges', express.static('public/badges'));

// Routes API groupées
app.use('/api', authRoutes);
app.use('/api', bookRoutes);
app.use('/api', userRoutes);    
app.use('/api/ai', aiRoutes);
app.use('/api/badges', badgesRoutes);

// Route de test
app.get('/', (req, res) => {
    res.json({ 
        message: 'API Bibliothèque avec authentification',
        version: '2.0',
        endpoints: {
            auth: {
                register: 'POST /api/register',
                login: 'POST /api/login'
            },
            user: {
                profile: 'GET /api/profile',
                updateProfile: 'PUT /api/profile',
                updatePassword: 'PUT /api/profile/password',
                deleteAccount: 'DELETE /api/profile'
            },
            books: {
                list: 'GET /api/livres',
                add: 'POST /api/livres',
                delete: 'DELETE /api/livres/:id'
            }
        }
    });
});

// ===============================================
// DÉMARRER LE SERVEUR
// ===============================================
app.listen(PORT, () => {
    console.log(`Serveur démarré sur http://localhost:${PORT}`);
});

// Fermer la bdd
process.on('SIGINT', () => {
    console.log('\nFermeture du serveur :)');
    db.close();
    process.exit(0);
});