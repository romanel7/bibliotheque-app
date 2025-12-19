import { GoogleGenerativeAI } from '@google/generative-ai';
import axios from 'axios';

export class GeminiService {
  
  private static getModel() {
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    
    if (!GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY manquante dans .env');
    }
    
    const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
    return genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  }
  
  /**
   * Récupère l'ISBN d'un livre via Google Books API
   */
    static async generateRecommendations(userBooks: any[]): Promise<any[]> {
      try {
          const model = this.getModel();

          // Définition de la map de statut pour TypeScript
          const statusMap: { [key: string]: string } = {
              'lu': '✅',
              'en cours': '📖',
              'à lire': '📚'
          };

          // Construction du contexte utilisateur avec statut
          const booksContext = userBooks.map(book => {
              // Utilisation sécurisée de la map avec vérification
              const statusEmoji = statusMap[book.status] || '📕';

              const ratingText = book.rating ? `${book.rating}/5 ⭐` : 'Pas encore noté';

              return `${statusEmoji} "${book.title}" par ${book.author} (${book.categories || 'Pas de catégorie'}) - ${ratingText}`;
          }).join('\n');

          const prompt = `Tu es un bibliothécaire passionné et chaleureux qui adore recommander des livres !
  Voici les lectures d'un utilisateur :
  ${booksContext}
  Contexte supplémentaire :
  - ✅ = Livre terminé et apprécié
  - 📖 = Livre en cours de lecture
  - 📚 = Dans sa liste "à lire"
  Ta mission : Recommande 5 livres qui correspondent vraiment à ses goûts !
  Pour chaque recommandation, explique de manière **naturelle, fun et personnalisée** pourquoi ce livre lui plairait. Utilise un ton amical, comme si tu parlais à un ami. Tu peux :
  - Faire des parallèles avec ses lectures
  - Mentionner des points communs entre les livres
  - Être enthousiaste et encourageant
  - Utiliser un langage vivant (évite le jargon trop formel)
  Exemples de style à adopter :
  ❌ Mauvais : "Ce livre explore des thématiques similaires."
  ✅ Bon : "Si tu as adoré l'atmosphère sombre de 1984, tu vas te régaler avec celui-ci !"
  ❌ Mauvais : "Un ouvrage pertinent compte tenu de vos préférences littéraires."
  ✅ Bon : "Vu ton amour pour les dystopies bien ficelées, ce livre va te tenir en haleine jusqu'à 3h du matin !"
  Réponds au format JSON suivant :
  [
    {
      "title": "Titre exact du livre",
      "author": "Nom complet de l'auteur",
      "reason": "Explication fun et personnalisée (2-3 phrases max)"
    }
  ]
  Réponds UNIQUEMENT avec le JSON valide, sans texte avant ou après, sans balises markdown.`;
          
          console.log('🤖 Appel Gemini pour recommandations personnalisées...');
          const result = await model.generateContent(prompt);
          const response = result.response;
          let content = response.text();

          // Nettoyer la réponse
          content = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

          // Extraire le JSON
          const jsonMatch = content.match(/\[[\s\S]*\]/);
          if (!jsonMatch) {
              console.error('❌ Pas de JSON trouvé dans la réponse:', content);
              throw new Error('Format de réponse invalide');
          }

          const recommendations = JSON.parse(jsonMatch[0]);
          console.log(`✅ ${recommendations.length} recommandations fun générées`);
          return recommendations;
      } catch (error: any) {
          console.error('❌ Erreur Gemini API:', error.message);
          throw new Error('Impossible de générer les recommandations');
      }
  }

  // backend/src/services/geminiService.ts (AJOUTER CECI À LA CLASSE)

/**
 * Génère un résumé pour un livre en se basant sur le titre, l'auteur et la description/mémo.
 */
static async generateBookSummary(title: string, author: string, memo: string): Promise<string> {
    try {
        const model = this.getModel();
        
        const prompt = `Tu es un expert littéraire.
        
        Ta mission : Rédige un résumé du livre intitulé "${title}" écrit par ${author}.
        
        Instructions :
        1. Le résumé doit être **accrocheur et concis** (maximum 4 phrases).
        2. Il doit être rédigé dans un style **enthousiaste et informatif**.
        3. Il doit donner envie de lire le livre sans révéler le dénouement (spoiler).
        
        Contexte supplémentaire (à utiliser si pertinent) :
        ${memo ? `Voici un mémo ou une description rapide du livre fourni par l'utilisateur : "${memo}"` : "Pas de mémo ou de description supplémentaire."}
        
        Réponds UNIQUEMENT avec le texte du résumé, sans texte avant ou après, sans balises markdown.`;

        console.log(`Appel Gemini pour résumer : "${title}"`);
        
        const result = await model.generateContent(prompt);
        const summary = result.response.text().trim();
        
        // Nettoyer si jamais Gemini a mis des guillemets autour du résumé
        const cleanSummary = summary.replace(/^"|"$/g, '');
        
        console.log(`✅ Résumé généré pour "${title}"`);
        return cleanSummary;
    } catch (error: any) {
        console.error('❌ Erreur Gemini API lors de la génération du résumé:', error.message);
        throw new Error('Impossible de générer le résumé du livre');
    }
}

}