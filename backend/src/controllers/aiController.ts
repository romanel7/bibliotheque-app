import { Response } from 'express';
//import { PerplexityService } from '../services/perplexityServices';
import { GeminiService } from '../services/geminiService';
import db from '../config/database';
import { BookSummary, BookWithCategories } from '../types/database';
import { AuthRequest } from '../middleware/auth';

export class AIController {
  
  /**
   * POST /api/ai/summary/:bookId
   * Génère un résumé pour un livre
   */
  static async generateSummary(req: AuthRequest, res: Response): Promise<void> {
    try {
      const bookId = parseInt(req.params.bookId);
      const userId = req.user!.id;

      // Récupérer les infos du livre (adaptation à ta structure FR)
      const book = db.prepare(`
        SELECT 
          b.*,
          b.titre as title,
          b.auteur as author,
          GROUP_CONCAT(bc.category) as categories
        FROM books b
        LEFT JOIN book_categories bc ON b.id = bc.book_id
        WHERE b.id = ? AND b.user_id = ?
        GROUP BY b.id
      `).get(bookId, userId) as any;

      if (!book) {
        res.status(404).json({ error: 'Livre non trouvé' });
        return;
      }

      // Vérifier si un résumé existe déjà
      const existingSummary = db.prepare(
        'SELECT summary FROM book_summaries WHERE book_id = ?'
      ).get(bookId) as BookSummary | undefined;

      if (existingSummary) {
        res.json({ 
          summary: existingSummary.summary, 
          isbn: book.isbn || null,
          cached: true 
        });
        return;
      }

      // Générer le résumé avec Perplexity
      //const summary = await PerplexityService.generateBookSummary(
      const summary = await GeminiService.generateBookSummary(
        book.title,
        book.author,
        book.memo // utilise le memo comme description
      );

      // Sauvegarder le résumé dans la DB
      db.prepare(`
        INSERT INTO book_summaries (book_id, summary, generated_at)
        VALUES (?, ?, datetime('now'))
      `).run(bookId, summary);

      res.json({ 
        summary, 
        isbn: book.isbn || null,
        cached: false 
      });
    } catch (error: any) {
      console.error('Erreur génération résumé:', error);
      res.status(500).json({ error: error.message || 'Erreur serveur' });
    }
  }

  /**
   * GET /api/ai/recommendations
   * Obtient les recommandations (affichage auto sur l'interface)
   */
  static async getRecommendations(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      // Vérifier si des recommandations récentes existent (< 7 jours)
      const cachedRecs = db.prepare(`
        SELECT recommendations, generated_at
        FROM cached_recommendations
        WHERE user_id = ? AND DATE(generated_at) > DATE('now', '-7 days')
        ORDER BY generated_at DESC
        LIMIT 1
      `).get(userId) as { recommendations: string; generated_at: string } | undefined;

      if (cachedRecs) {
        console.log(` Recommandations en cache pour user ${userId}`);
        res.json({ 
          recommendations: JSON.parse(cachedRecs.recommendations),
          cached: true,
          generatedAt: cachedRecs.generated_at
        });
        return;
      }

      // Récupérer les livres de l'utilisateur (adaptation à ta structure FR)
      const userBooks = db.prepare(`
  SELECT 
    b.id,
    b.titre as title,
    b.auteur as author,
    b.note as rating,
    b.status as status,
    GROUP_CONCAT(bc.category) as categories
  FROM books b
  LEFT JOIN book_categories bc ON b.id = bc.book_id
  WHERE b.user_id = ? 
    AND b.status != 'abandonné'
    AND (b.note >= 3 OR b.status = 'en cours' OR b.status = 'à lire')
  GROUP BY b.id
  ORDER BY 
    CASE b.status 
      WHEN 'lu' THEN 1 
      WHEN 'en cours' THEN 2 
      WHEN 'à lire' THEN 3 
    END,
    b.note DESC
  LIMIT 15
`).all(userId) as any[];

      if (userBooks.length === 0) {
        res.status(400).json({ 
          error: 'Pas assez de livres notés pour générer des recommandations' 
        });
        return;
      }

      // Formater les catégories
      const formattedBooks = userBooks.map((book: any) => ({
        ...book,
        categories: book.categories ? book.categories.split(',') : []
      }));

      console.log(`🤖 Génération de nouvelles recommandations pour user ${userId}`);
      console.log(`Basé sur ${formattedBooks.length} livres notés`);
      
      // Générer les recommandations avec Perplexity
      //const recommendations = await PerplexityService.generateRecommendations(formattedBooks);
      const recommendations = await GeminiService.generateRecommendations(formattedBooks);

      // Sauvegarder en cache pour 7 jours
      db.prepare(`
        INSERT INTO cached_recommendations (user_id, recommendations, generated_at)
        VALUES (?, ?, datetime('now'))
      `).run(userId, JSON.stringify(recommendations));

      res.json({ 
        recommendations, 
        cached: false,
        generatedAt: new Date().toISOString()
      });
    } catch (error: any) {
      console.error('Erreur génération recommandations:', error);
      res.status(500).json({ error: error.message || 'Erreur serveur' });
    }
  }
}