// Types pour les résultats de la base de données

export interface Book {
  id: number;
  user_id: number;
  title: string;
  author: string;
  isbn?: string;
  description?: string;
  cover_url?: string;
  publisher?: string;
  published_date?: string;
  page_count?: number;
  language?: string;
  rating?: number;
  status?: string;
  personal_notes?: string;
  start_date?: string;
  end_date?: string;
  created_at: string;
}

export interface BookSummary {
  id: number;
  book_id: number;
  summary: string;
  generated_at: string;
}

export interface BookWithCategories extends Book {
  categories: string; // Catégories concaténées (résultat de GROUP_CONCAT)
}

export interface CachedRecommendations {
  id: number;
  user_id: number;
  recommendations: string; // JSON string
  generated_at: string;
}
