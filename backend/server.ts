import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import Database from 'better-sqlite3';
import cors from 'cors';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = 3000;
const JWT_SECRET = 'votre_secret_jwt_super_securise_a_changer'; // À mettre dans un .env en production

// Middleware
app.use(cors());
app.use(express.json());

// Connexion à la base de données
const db = new Database(join(__dirname, 'bibliotheque.db'));
db.exec('PRAGMA foreign_keys = ON');

// Interface pour TypeScript
interface UserPayload {
    id: number;
    username: string;
    email: string;
}

// Middleware d'authentification
const authenticateToken = (req: Request & { user?: UserPayload }, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Format: Bearer TOKEN

    if (!token) {
        return res.status(401).json({ error: 'Token manquant' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Token invalide' });
        }
        req.user = user as UserPayload;
        next();
    });
};

// ============ ROUTES D'AUTHENTIFICATION ============

// Route de test
app.get('/', (req: Request, res: Response) => {
    res.json({ 
        message: 'API Bibliothèque avec authentification',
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

// INSCRIPTION
app.post('/api/register', async (req: Request, res: Response) => {
    const { username, email, password } = req.body;

    // Validation
    if (!username || !email || !password) {
        return res.status(400).json({ error: 'Tous les champs sont requis' });
    }

    if (password.length < 6) {
        return res.status(400).json({ error: 'Le mot de passe doit faire au moins 6 caractères' });
    }

    try {
        // Vérifier si l'utilisateur existe déjà
        const existingUser = db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(username, email);
        
        if (existingUser) {
            return res.status(400).json({ error: 'Nom d\'utilisateur ou email déjà utilisé' });
        }

        // Hasher le mot de passe
        const hashedPassword = await bcrypt.hash(password, 10);

        // Créer l'utilisateur
        const stmt = db.prepare('INSERT INTO users (username, email, password) VALUES (?, ?, ?)');
        const result = stmt.run(username, email, hashedPassword);

        // Créer le token
        const token = jwt.sign(
            { id: result.lastInsertRowid, username, email },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.status(201).json({
            message: 'Inscription réussie',
            token,
            user: {
                id: result.lastInsertRowid,
                username,
                email
            }
        });

    } catch (error) {
        console.error('Erreur inscription:', error);
        res.status(500).json({ error: 'Erreur lors de l\'inscription' });
    }
});

// CONNEXION
app.post('/api/login', async (req: Request, res: Response) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Nom d\'utilisateur et mot de passe requis' });
    }

    try {
        // Chercher l'utilisateur
        const user = db.prepare('SELECT * FROM users WHERE username = ? OR email = ?').get(username, username) as any;

        if (!user) {
            return res.status(401).json({ error: 'Identifiants invalides' });
        }

        // Vérifier le mot de passe
        const validPassword = await bcrypt.compare(password, user.password);

        if (!validPassword) {
            return res.status(401).json({ error: 'Identifiants invalides' });
        }

        // Créer le token
        const token = jwt.sign(
            { id: user.id, username: user.username, email: user.email },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            message: 'Connexion réussie',
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email
            }
        });

    } catch (error) {
        console.error('Erreur connexion:', error);
        res.status(500).json({ error: 'Erreur lors de la connexion' });
    }
});

// PROFIL UTILISATEUR
app.get('/api/profile', authenticateToken, (req: Request & { user?: UserPayload }, res: Response) => {
    const user = db.prepare('SELECT id, username, email, date_inscription FROM users WHERE id = ?').get(req.user!.id) as any;
    
    if (!user) {
        return res.status(404).json({ error: 'Utilisateur non trouvé' });
    }

    // Compter les livres de l'utilisateur
    const stats = db.prepare(`
        SELECT 
            COUNT(*) as total_livres,
            COUNT(CASE WHEN status = 'lu' THEN 1 END) as livres_lus,
            COUNT(CASE WHEN status = 'en_cours' THEN 1 END) as livres_en_cours,
            AVG(note) as note_moyenne
        FROM books 
        WHERE user_id = ?
    `).get(req.user!.id) as any;

    res.json({
        ...user,
        stats: {
            total_livres: stats.total_livres || 0,
            livres_lus: stats.livres_lus || 0,
            livres_en_cours: stats.livres_en_cours || 0,
            note_moyenne: stats.note_moyenne ? parseFloat(stats.note_moyenne.toFixed(2)) : 0
        }
    });
});

// ============ ROUTES LIVRES (modifiées pour gérer les utilisateurs) ============

// LISTE DES LIVRES (de l'utilisateur connecté)
app.get('/api/livres', authenticateToken, (req: Request & { user?: UserPayload }, res: Response) => {
    try {
        const livres = db.prepare('SELECT * FROM books WHERE user_id = ? ORDER BY date_ajout DESC').all(req.user!.id);
        res.json(livres);
    } catch (error) {
        console.error('Erreur récupération livres:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération des livres' });
    }
});

// AJOUTER UN LIVRE (pour l'utilisateur connecté)
app.post('/api/livres', authenticateToken, (req: Request & { user?: UserPayload }, res: Response) => {
    const { titre, auteur, isbn, note, status, memo, image_url, date_lecture } = req.body;

    if (!titre || !auteur) {
        return res.status(400).json({ error: 'Le titre et l\'auteur sont requis' });
    }

    try {
        const stmt = db.prepare(`
            INSERT INTO books (titre, auteur, isbn, note, status, memo, image_url, date_lecture, user_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const result = stmt.run(
            titre,
            auteur,
            isbn || null,
            note || null,
            status || 'non_lu',
            memo || null,
            image_url || null,
            date_lecture || null,
            req.user!.id
        );

        const nouveauLivre = db.prepare('SELECT * FROM books WHERE id = ?').get(result.lastInsertRowid);

        res.status(201).json({
            message: 'Livre ajouté avec succès',
            livre: nouveauLivre
        });

    } catch (error) {
        console.error('Erreur ajout livre:', error);
        console.error('Détails:', error);  // ✅ Affiche plus de détails
        res.status(500).json({ error: 'Erreur lors de l\'ajout du livre' });
    }
});

// SUPPRIMER UN LIVRE (seulement si appartient à l'utilisateur)
app.delete('/api/livres/:id', authenticateToken, (req: Request & { user?: UserPayload }, res: Response) => {
    const { id } = req.params;

    try {
        // Vérifier que le livre appartient bien à l'utilisateur
        const livre = db.prepare('SELECT * FROM books WHERE id = ? AND user_id = ?').get(id, req.user!.id);
        
        if (!livre) {
            return res.status(404).json({ error: 'Livre non trouvé ou non autorisé' });
        }

        const stmt = db.prepare('DELETE FROM books WHERE id = ? AND user_id = ?');
        stmt.run(id, req.user!.id);

        res.json({ message: 'Livre supprimé avec succès' });

    } catch (error) {
        console.error('Erreur suppression livre:', error);
        res.status(500).json({ error: 'Erreur lors de la suppression du livre' });
    }
});

// Route publique pour tester sans authentification (à supprimer en production)
app.get('/api/livres/public', (req: Request, res: Response) => {
    try {
        const livres = db.prepare('SELECT * FROM books ORDER BY date_ajout DESC LIMIT 10').all();
        res.json(livres);
    } catch (error) {
        res.status(500).json({ error: 'Erreur lors de la récupération des livres publics' });
    }
});

// Démarrer le serveur
app.listen(PORT, () => {
    console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`);
    console.log('📚 API Bibliothèque avec authentification active');
    console.log('🔐 Routes protégées : /api/livres, /api/profile');
    console.log('🔓 Routes publiques : /api/register, /api/login');
});

// Fermer proprement la base de données
process.on('SIGINT', () => {
    console.log('\n👋 Fermeture du serveur...');
    db.close();
    process.exit(0);
});