import type { Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import db from '../config/database.js';
import { JWT_SECRET, type AuthRequest } from '../middleware/auth.js';

// INSCRIPTION
export const register = async (req: AuthRequest, res: Response): Promise<void> => {
    const { username, email, password } = req.body;

    // Validation
    if (!username || !email || !password) {
        res.status(400).json({ error: 'Tous les champs sont requis' });
        return;
    }

    if (password.length < 6) {
        res.status(400).json({ error: 'Le mot de passe doit faire au moins 6 caractères' });
        return;
    }

    try {
        // Vérifier si l'utilisateur existe déjà
        const existingUser = db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(username, email);
        
        if (existingUser) {
            res.status(400).json({ error: 'Nom d\'utilisateur ou email déjà utilisé' });
            return;
        }

        // Hasher le mot de passe (salt rounds = 10 : cbm de fois l'opération est effectué)
        const hashedPassword = await bcrypt.hash(password, 10);

        // Créer l'utilisateur
        const stmt = db.prepare('INSERT INTO users (username, email, password) VALUES (?, ?, ?)');
        const result = stmt.run(username, email, hashedPassword);

        // Créer le token (7d : expire tous les 7 jours)
        const token = jwt.sign(
            { id: result.lastInsertRowid, username, email },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        // Envois le token a l'app mobile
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
};

// CONNEXION
export const login = async (req: AuthRequest, res: Response): Promise<void> => {
    const { username, password } = req.body;

    if (!username || !password) {
        res.status(400).json({ error: 'Nom d\'utilisateur et mot de passe requis' });
        return;
    }

    try {
        // Chercher l'utilisateur
        const user = db.prepare('SELECT * FROM users WHERE username = ? OR email = ?').get(username, username) as any;

        if (!user) {
            res.status(401).json({ error: 'Identifiants invalides' });
            return;
        }

        // Vérifier le mot de passe
        const validPassword = await bcrypt.compare(password, user.password);

        if (!validPassword) {
            res.status(401).json({ error: 'Identifiants invalides' });
            return;
        }

        // Créer le token (ou un nouveau)
        const token = jwt.sign(
            { id: user.id, username: user.username, email: user.email },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        // Renvois le token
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
};

// PROFIL UTILISATEUR
export const getProfile = (req: AuthRequest, res: Response): void => {
    const user = db.prepare('SELECT id, username, email, date_inscription FROM users WHERE id = ?').get(req.user!.id) as any;
    
    if (!user) {
        res.status(404).json({ error: 'Utilisateur non trouvé' });
        return;
    }

    // Compter les livres de l'utilisateur
    const stats = db.prepare(`
        SELECT 
            COUNT(*) as total_livres,
            COUNT(CASE WHEN status = 'lu' THEN 1 END) as livres_lus,
            COUNT(CASE WHEN status = 'en cours' THEN 1 END) as livres_en_cours,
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
};