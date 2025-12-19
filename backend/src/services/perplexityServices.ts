import axios from 'axios';

const PERPLEXITY_API_URL = 'https://api.perplexity.ai/chat/completions';
const API_KEY = process.env.PERPLEXITY_API_KEY;

// Modèle économique
const MODEL = 'llama-3.1-sonar-small-128k-online';

export class PerplexityService {
  
  static async generateBookSummary(
    title: string, 
    author: string, 
    description?: string
  ): Promise<string> {
    try {
      // Prompt optimisé (plus court = moins cher)
      const prompt = `Résume en français "${title}" de ${author} en 200 mots.
      Inclus : thèmes principaux, intrigue (sans spoilers), style.
      ${description ? `Description : ${description}` : ''}`;

      const response = await axios.post(
        PERPLEXITY_API_URL,
        {
          model: MODEL, // Utilise le modèle économique
          messages: [
            {
              role: 'system',
              content: 'Tu crées des résumés de livres concis et engageants.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.7,
          max_tokens: 400 // Réduit de 500 à 400 pour économiser
        },
        {
          headers: {
            'Authorization': `Bearer ${API_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data.choices[0].message.content;
    } catch (error: any) {
      console.error('Erreur Perplexity:', error.response?.data || error.message);
      throw new Error('Impossible de générer le résumé');
    }
  }

  static async generateRecommendations(userBooks: any[]): Promise<any[]> {
    try {
      // Limite à 5 livres max pour réduire la taille du prompt
      const topBooks = userBooks.slice(0, 5);
      
      const booksContext = topBooks.map(book => 
        `"${book.title}" - ${book.author} (${book.rating}/5)`
      ).join('\n');

      const prompt = `Livres appréciés :
${booksContext}

Recommande 5 livres similaires. Format JSON uniquement :
[{"title":"...","author":"...","reason":"..."}]`;

      const response = await axios.post(
        PERPLEXITY_API_URL,
        {
          model: MODEL,
          messages: [
            {
              role: 'system',
              content: 'Tu recommandes des livres. Réponds en JSON valide uniquement.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.8,
          max_tokens: 800 // Réduit de 1000 à 800
        },
        {
          headers: {
            'Authorization': `Bearer ${API_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const content = response.data.choices[0].message.content;
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      
      if (!jsonMatch) {
        throw new Error('Format de réponse invalide');
      }
      
      return JSON.parse(jsonMatch[0]);
    } catch (error: any) {
      console.error('Erreur Perplexity:', error.response?.data || error.message);
      throw new Error('Impossible de générer les recommandations');
    }
  }
}