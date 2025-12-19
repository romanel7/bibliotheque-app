import type { Response } from 'express';
import db from '../config/database.js';
import type { AuthRequest } from '../middleware/auth.js';
import bcrypt from 'bcrypt';

// RÉCUPÉRER LE PROFIL UTILISATEUR
export const getUserProfile = (req: AuthRequest, res: Response): void => {
    try {
        const user = db.prepare('SELECT id, username, email FROM users WHERE id = ?')
            .get(req.user!.id) as any;

        if (!user) {
            res.status(404).json({ error: 'Utilisateur non trouvé' });
            return;
        }

        res.json({
            id: user.id,
            username: user.username,
            email: user.email
        });
    } catch (error) {
        console.error('Erreur récupération profil:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération du profil' });
    }
};

// MODIFIER LE PROFIL (username et/ou email)
export const updateUserProfile = (req: AuthRequest, res: Response): void => {
    const { username, email } = req.body;

    // Validation
    if (!username && !email) {
        res.status(400).json({ error: 'Au moins un champ (username ou email) doit être fourni' });
        return;
    }

    try {
        // Vérifier si le username existe déjà (si modifié)
        if (username) {
            const existingUser = db.prepare('SELECT id FROM users WHERE username = ? AND id != ?')
                .get(username, req.user!.id);
            
            if (existingUser) {
                res.status(400).json({ error: 'Ce nom d\'utilisateur est déjà pris' });
                return;
            }
        }

        // Vérifier si l'email existe déjà (si modifié)
        if (email) {
            const existingEmail = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?')
                .get(email, req.user!.id);
            
            if (existingEmail) {
                res.status(400).json({ error: 'Cet email est déjà utilisé' });
                return;
            }
        }

        // Construire la requête de mise à jour dynamiquement
        const updates: string[] = [];
        const values: any[] = [];

        if (username) {
            updates.push('username = ?');
            values.push(username);
        }

        if (email) {
            updates.push('email = ?');
            values.push(email);
        }

        values.push(req.user!.id);

        const stmt = db.prepare(`
            UPDATE users 
            SET ${updates.join(', ')}
            WHERE id = ?
        `);

        stmt.run(...values);

        // Récupérer les infos mises à jour
        const updatedUser = db.prepare('SELECT id, username, email FROM users WHERE id = ?')
            .get(req.user!.id) as any;

        res.json({
            message: 'Profil mis à jour avec succès',
            user: updatedUser
        });

    } catch (error) {
        console.error('Erreur mise à jour profil:', error);
        res.status(500).json({ error: 'Erreur lors de la mise à jour du profil' });
    }
};

// MODIFIER LE MOT DE PASSE
export const updatePassword = (req: AuthRequest, res: Response): void => {
    const { currentPassword, newPassword } = req.body;

    // Validation
    if (!currentPassword || !newPassword) {
        res.status(400).json({ error: 'Le mot de passe actuel et le nouveau mot de passe sont requis' });
        return;
    }

    if (newPassword.length < 6) {
        res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 6 caractères' });
        return;
    }

    try {
        // Récupérer le mot de passe actuel
        const user = db.prepare('SELECT password FROM users WHERE id = ?')
            .get(req.user!.id) as any;

        if (!user) {
            res.status(404).json({ error: 'Utilisateur non trouvé' });
            return;
        }

        // Vérifier le mot de passe actuel
        const isPasswordValid = bcrypt.compareSync(currentPassword, user.password);
        
        if (!isPasswordValid) {
            res.status(401).json({ error: 'Mot de passe actuel incorrect' });
            return;
        }

        // Hasher le nouveau mot de passe
        const hashedPassword = bcrypt.hashSync(newPassword, 10);

        // Mettre à jour
        const stmt = db.prepare('UPDATE users SET password = ? WHERE id = ?');
        stmt.run(hashedPassword, req.user!.id);

        res.json({ message: 'Mot de passe modifié avec succès' });

    } catch (error) {
        console.error('Erreur modification mot de passe:', error);
        res.status(500).json({ error: 'Erreur lors de la modification du mot de passe' });
    }
};

// SUPPRIMER LE COMPTE
export const deleteAccount = (req: AuthRequest, res: Response): void => {
    const { password } = req.body;

    // Validation
    if (!password) {
        res.status(400).json({ error: 'Le mot de passe est requis pour supprimer le compte' });
        return;
    }

    try {
        // Récupérer l'utilisateur
        const user = db.prepare('SELECT password FROM users WHERE id = ?')
            .get(req.user!.id) as any;

        if (!user) {
            res.status(404).json({ error: 'Utilisateur non trouvé' });
            return;
        }

        // Vérifier le mot de passe
        const isPasswordValid = bcrypt.compareSync(password, user.password);
        
        if (!isPasswordValid) {
            res.status(401).json({ error: 'Mot de passe incorrect' });
            return;
        }

        // Supprimer tous les livres de l'utilisateur (CASCADE supprime aussi les catégories)
        db.prepare('DELETE FROM books WHERE user_id = ?').run(req.user!.id);

        // Supprimer l'utilisateur
        db.prepare('DELETE FROM users WHERE id = ?').run(req.user!.id);

        res.json({ message: 'Compte supprimé avec succès' });

    } catch (error) {
        console.error('Erreur suppression compte:', error);
        res.status(500).json({ error: 'Erreur lors de la suppression du compte' });
    }
};