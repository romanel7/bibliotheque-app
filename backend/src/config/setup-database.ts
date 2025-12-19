import db from './database.js';
import bcrypt from 'bcrypt';

console.log(' Initialisation de la base de données...\n');

// Créer la table users
db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        date_inscription DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);
console.log(' Table "users" créée');

// Créer la table books
db.exec(`
    CREATE TABLE IF NOT EXISTS books (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        titre TEXT NOT NULL,
        auteur TEXT NOT NULL,
        isbn TEXT,
        publisher TEXT,
        published_date TEXT,
        page_count INTEGER,
        language TEXT DEFAULT 'fr',
        average_rating_google REAL,
        note INTEGER CHECK(note >= 0 AND note <= 5),
        status TEXT CHECK(status IN ('à lire', 'en cours', 'lu', 'abandonné')) DEFAULT 'à lire',
        memo TEXT,
        image_url TEXT,
        date_lecture DATE,
        date_ajout DATETIME DEFAULT CURRENT_TIMESTAMP,
        date_modification DATETIME DEFAULT CURRENT_TIMESTAMP,
        user_id INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
`);
console.log(' Table "books" créée');

// Créer la table book_categories
db.exec(`
    CREATE TABLE IF NOT EXISTS book_categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        book_id INTEGER NOT NULL,
        category TEXT NOT NULL,
        FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
    )
`);
console.log(' Table "book_categories" créée');

// Index pour améliorer les performances
db.exec(`
    CREATE INDEX IF NOT EXISTS idx_book_categories_book_id 
    ON book_categories(book_id)
`);
db.exec(`
    CREATE INDEX IF NOT EXISTS idx_book_categories_category 
    ON book_categories(category)
`);
console.log(' Index créés');

// ========================================
// TABLES POUR L'IA
// ========================================
console.log('🤖 Création des tables AI...');

// Cache des résumés IA
db.exec(`
  CREATE TABLE IF NOT EXISTS book_summaries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    book_id INTEGER NOT NULL,
    summary TEXT NOT NULL,
    generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
  )
`);
console.log(' Table "book_summaries" créée');

// Cache des recommandations IA (7 jours)
db.exec(`
  CREATE TABLE IF NOT EXISTS cached_recommendations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    recommendations TEXT NOT NULL,
    generated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);
console.log(' Table "cached_recommendations" créée');

// Créer un utilisateur de TEST
async function createTestUser() {
    try {
        const hashedPassword = await bcrypt.hash('password123', 10);
        
        const stmt = db.prepare(`
            INSERT OR IGNORE INTO users (username, email, password) 
            VALUES (?, ?, ?)
        `);
        
        const result = stmt.run('testuser', 'test@example.com', hashedPassword);
        
        if (result.changes > 0) {
            console.log(' Utilisateur de test créé : testuser / password123');
        } else {
            console.log('ℹ️  Utilisateur de test déjà existant');
        }
    } catch (error) {
        console.error(' Erreur création utilisateur de test:', error);
    }
}

// Créer l'utilisateur de test
await createTestUser();

// Afficher les statistiques
const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as any;
const bookCount = db.prepare('SELECT COUNT(*) as count FROM books').get() as any;

console.log(`\n Statistiques :`);
console.log(`   - ${userCount.count} utilisateur(s)`);
console.log(`   - ${bookCount.count} livre(s)`);

console.log('\n✨ ✨ ✨ Base de données configurée avec succès ! ✨ ✨ ✨\n');
console.log(' Status valides : "à lire", "en cours", "lu", "abandonné"\n');