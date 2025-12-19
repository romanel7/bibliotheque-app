import { Response } from 'express';
import db from '../config/database';
import { AuthRequest } from '../middleware/auth';

const BADGE_LEVELS = [
  { name: 'Débutant', minBooks: 1, maxBooks: 2, image: 'badge_debutant.png' },
  { name: 'Novice', minBooks: 3, maxBooks: 4, image: 'badge_novice.png' },
  { name: 'Amateur', minBooks: 5, maxBooks: 9, image: 'badge_amateur.png' },
  { name: 'Passionné', minBooks: 10, maxBooks: 19, image: 'badge_passionne.png' },
  { name: 'Expert', minBooks: 20, maxBooks: 29, image: 'badge_expert.png' },
  { name: 'Maître', minBooks: 30, maxBooks: 39, image: 'badge_maitre.png' },
  { name: 'Légende', minBooks: 40, maxBooks: 999999, image: 'badge_legende.png' }
];

export class BadgesController {
  static getBadges(req: AuthRequest, res: Response): void {
    try {
      const userId = req.user!.id;

      // Compter les livres LUS de l'utilisateur
      const result = db.prepare(`
        SELECT COUNT(*) as count 
        FROM books 
        WHERE user_id = ? AND status = 'lu'
      `).get(userId) as { count: number };

      const booksRead = result.count;

      // Calculer les badges avec progression INDIVIDUELLE
      const badges = BADGE_LEVELS.map((level, index) => {
        const isUnlocked = booksRead >= level.minBooks;
        
        // Calculer la progression : livres_lus / objectif_du_badge
           let progress = 0;
        
        if (isUnlocked) {
          // Si le badge est débloqué, barre à 100%
          progress = 100;
        } else {
          // Sinon, calculer la progression vers le débloquage
          progress = Math.min(100, Math.round((booksRead / level.minBooks) * 100));
        }

        return {
          id: index + 1,
          name: level.name,
          minBooks: level.minBooks,
          maxBooks: level.maxBooks,
          imageUrl: `/badges/${level.image}`,
          isUnlocked: isUnlocked,
          progress: progress,
          booksNeeded: Math.max(0, level.minBooks - booksRead)
        };
      });

      res.json({
        badges: badges,
        totalBooksRead: booksRead
      });

    } catch (error: any) {
      console.error('Erreur badges:', error);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }
}