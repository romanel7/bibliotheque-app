import type { Response } from 'express';
import db from '../config/database.js';
import type { AuthRequest } from '../middleware/auth.js';

// LISTE DES LIVRES avec leurs catégories
export const getAllBooks = (req: AuthRequest, res: Response): void => {
    try {
        // Récupérer les livres
        const livres = db.prepare('SELECT * FROM books WHERE user_id = ? ORDER BY date_ajout DESC')
            .all(req.user!.id) as any[];

        // Pour chaque livre, récupérer ses catégories
        const livresAvecCategories = livres.map(livre => {
            const categories = db.prepare('SELECT category FROM book_categories WHERE book_id = ?')
                .all(livre.id)
                .map((row: any) => row.category);

            return {
                ...livre,
                categories: categories  // ✅ Tableau de catégories
            };
        });

        res.json(livresAvecCategories);
    } catch (error) {
        console.error('Erreur récupération livres:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération des livres' });
    }
};

// AJOUTER UN LIVRE avec catégories
export const addBook = (req: AuthRequest, res: Response): void => {
    const { 
        titre, 
        auteur, 
        categories,  // ✅ CHANGEMENT : tableau au lieu de category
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
        // ✅ ÉTAPE 1 : Insérer le livre (SANS category)
        const stmt = db.prepare(`
            INSERT INTO books (
                titre, auteur, isbn, 
                publisher, published_date, page_count, language, average_rating_google,
                note, status, memo, image_url, date_lecture, user_id
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const result = stmt.run(
            titre,
            auteur,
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

        const bookId = result.lastInsertRowid;

        // ✅ ÉTAPE 2 : Insérer les catégories si présentes
        if (categories && Array.isArray(categories) && categories.length > 0) {
            const categoryStmt = db.prepare(`
                INSERT INTO book_categories (book_id, category)
                VALUES (?, ?)
            `);

            const insertCategories = db.transaction((cats: string[]) => {
                for (const cat of cats) {
                    if (cat && cat.trim()) {
                        categoryStmt.run(bookId, cat.trim());
                    }
                }
            });

            insertCategories(categories);
        }

        // ✅ ÉTAPE 3 : Récupérer le livre avec ses catégories
       const nouveauLivre = db.prepare('SELECT * FROM books WHERE id = ?').get(bookId) as any;
        const livreCategories = db.prepare('SELECT category FROM book_categories WHERE book_id = ?')
            .all(bookId)
            .map((row: any) => row.category);

        res.status(201).json({
            message: 'Livre ajouté avec succès',
            livre: {
                ...nouveauLivre,
                categories: livreCategories
            }
        });

    } catch (error) {
        console.error('Erreur ajout livre:', error);
        res.status(500).json({ error: 'Erreur lors de l\'ajout du livre' });
    }
};

// MODIFIER UN LIVRE avec catégories
export const updateBook = (req: AuthRequest, res: Response): void => {
    console.log('🔵 PUT /api/livres/:id reçu !');
    console.log('🔵 ID:', req.params.id);
    console.log('🔵 Body:', req.body);
    
    const { id } = req.params;
    const { 
        titre, 
        auteur, 
        categories, 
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

    const validStatuses = ['à lire', 'en cours', 'lu', 'abandonné'];
    if (status && !validStatuses.includes(status)) {
        res.status(400).json({ 
            error: `Status invalide. Valeurs acceptées : ${validStatuses.join(', ')}` 
        });
        return;
    }

    try {
        // Vérifier que le livre appartient bien à l'utilisateur
        const livre = db.prepare('SELECT * FROM books WHERE id = ? AND user_id = ?')
            .get(id, req.user!.id);
        
        if (!livre) {
            res.status(404).json({ error: 'Livre non trouvé ou non autorisé' });
            return;
        }

        // 1 : Mettre à jour le livre
        const stmt = db.prepare(`
            UPDATE books SET 
                titre = ?, 
                auteur = ?, 
                isbn = ?, 
                publisher = ?,
                published_date = ?,
                page_count = ?,
                language = ?,
                average_rating_google = ?,
                note = ?, 
                status = ?, 
                memo = ?, 
                image_url = ?, 
                date_lecture = ?,
                date_modification = CURRENT_TIMESTAMP
            WHERE id = ? AND user_id = ?
        `);

        stmt.run(
            titre,
            auteur,
            isbn || null,
            publisher || null,
            published_date || null,
            page_count || null,
            language || 'fr',
            average_rating_google || null,
            note || null,
            status || 'à lire',
            memo || null,
            image_url || null,
            date_lecture || null,
            id,
            req.user!.id
        );

        // 2 : Supprimer les anciennes catégories
        db.prepare('DELETE FROM book_categories WHERE book_id = ?').run(id);

        // ÉTAPE 3 : Insérer les nouvelles catégories
        if (categories && Array.isArray(categories) && categories.length > 0) {
            const categoryStmt = db.prepare(`
                INSERT INTO book_categories (book_id, category)
                VALUES (?, ?)
            `);

            const insertCategories = db.transaction((cats: string[]) => {
                for (const cat of cats) {
                    if (cat && cat.trim()) {
                        categoryStmt.run(id, cat.trim());
                    }
                }
            });

            insertCategories(categories);
        }

        // 4 : Récupérer le livre modifié avec ses catégories
        const livreModifie = db.prepare('SELECT * FROM books WHERE id = ?').get(id) as any;
        const livreCategories = db.prepare('SELECT category FROM book_categories WHERE book_id = ?')
            .all(id)
            .map((row: any) => row.category);

        res.json({
            message: 'Livre modifié avec succès',
            livre: {
                ...livreModifie,
                categories: livreCategories
            }
        });

    } catch (error) {
        console.error('Erreur modification livre:', error);
        res.status(500).json({ error: 'Erreur lors de la modification du livre' });
    }
};

// RÉCUPÉRER UN LIVRE SPÉCIFIQUE avec catégories
export const getBookById = (req: AuthRequest, res: Response): void => {
    const { id } = req.params;

    try {
        const livre = db.prepare('SELECT * FROM books WHERE id = ? AND user_id = ?')
            .get(id, req.user!.id);
        
        if (!livre) {
            res.status(404).json({ error: 'Livre non trouvé' });
            return;
        }

        // Récupérer les catégories
        const categories = db.prepare('SELECT category FROM book_categories WHERE book_id = ?')
            .all(id)
            .map((row: any) => row.category);

        res.json({
            ...livre,
            categories: categories
        });

    } catch (error) {
        console.error('Erreur récupération livre:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération du livre' });
    }
};

// SUPPRIMER UN LIVRE
export const deleteBook = (req: AuthRequest, res: Response): void => {
    const { id } = req.params;

    try {
        const livre = db.prepare('SELECT * FROM books WHERE id = ? AND user_id = ?')
            .get(id, req.user!.id);
        
        if (!livre) {
            res.status(404).json({ error: 'Livre non trouvé ou non autorisé' });
            return;
        }

        // DELETE CASCADE supprime automatiquement les catégories
        const stmt = db.prepare('DELETE FROM books WHERE id = ? AND user_id = ?');
        stmt.run(id, req.user!.id);

        res.json({ message: 'Livre supprimé avec succès' });

    } catch (error) {
        console.error('Erreur suppression livre:', error);
        res.status(500).json({ error: 'Erreur lors de la suppression du livre' });
    }
};