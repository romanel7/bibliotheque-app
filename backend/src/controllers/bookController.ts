import type { Response } from 'express';
import db from '../config/database.js';
import type { AuthRequest } from '../middleware/auth.js';

// LISTE DES LIVRES (de l'utilisateur connecté)
export const getAllBooks = (req: AuthRequest, res: Response): void => {
    try {
        const livres = db.prepare('SELECT * FROM books WHERE user_id = ? ORDER BY date_ajout DESC').all(req.user!.id);
        res.json(livres);
    } catch (error) {
        console.error('Erreur récupération livres:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération des livres' });
    }
};

// AJOUTER UN LIVRE (pour l'utilisateur connecté)
export const addBook = (req: AuthRequest, res: Response): void => {
   const { 
    titre, 
    auteur, 
    category, 
    isbn, 
    publisher,
    published_date,
    page_count,
    language,
    average_rating_google,
    note, 
    status, 
    memo, 
    image_url, 
    date_lecture 
} = req.body;

    // Validation
    if (!titre || !auteur) {
        res.status(400).json({ error: 'Le titre et l\'auteur sont requis' });
        return;
    }

    // Valider le status
    const validStatuses = ['à lire', 'en cours', 'lu', 'abandonné'];
    const bookStatus = status || 'à lire'; 
    
    if (!validStatuses.includes(bookStatus)) {
        res.status(400).json({ 
            error: `Status invalide. Valeurs acceptées : ${validStatuses.join(', ')}` 
        });
        return;
    }

    try {
       const stmt = db.prepare(`
            INSERT INTO books (
                titre, auteur, category, isbn, 
                publisher, published_date, page_count, language, average_rating_google,
                note, status, memo, image_url, date_lecture, user_id
            )
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const result = stmt.run(
            titre,
            auteur,
            category || null,
            isbn || null,
            publisher || null,
            published_date || null,
            page_count || null,
            language || 'fr',
            average_rating_google || null,
            note || null,
            bookStatus,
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
        res.status(500).json({ error: 'Erreur lors de l\'ajout du livre' });
    }
};

// SUPPRIMER UN LIVRE (seulement si appartient à l'utilisateur)
export const deleteBook = (req: AuthRequest, res: Response): void => {
    const { id } = req.params;

    try {
        // Vérifier que le livre appartient bien à l'utilisateur
        const livre = db.prepare('SELECT * FROM books WHERE id = ? AND user_id = ?').get(id, req.user!.id);
        
        if (!livre) {
            res.status(404).json({ error: 'Livre non trouvé ou non autorisé' });
            return;
        }

        const stmt = db.prepare('DELETE FROM books WHERE id = ? AND user_id = ?');
        stmt.run(id, req.user!.id);

        res.json({ message: 'Livre supprimé avec succès' });

    } catch (error) {
        console.error('Erreur suppression livre:', error);
        res.status(500).json({ error: 'Erreur lors de la suppression du livre' });
    }
};