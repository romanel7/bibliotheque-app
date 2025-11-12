import Database from 'better-sqlite3';
import bcrypt from 'bcrypt';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Créer/ouvrir la base de données
const db = new Database(join(__dirname, '..', 'bibliotheque.db'));

// Activer les clés étrangères
db.exec('PRAGMA foreign_keys = ON');

console.log('🔧 Initialisation de la base de données...\n');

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

console.log('✅ Table "users" créée');

// Créer la table books 
db.exec(`
    CREATE TABLE IF NOT EXISTS books (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        titre TEXT NOT NULL,
        auteur TEXT NOT NULL,
        category TEXT,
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
        user_id INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
`);

console.log('Table books créée');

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
            console.log('Utilisateur de test créé : testuser / password123');
        } else {
            console.log('Utilisateur de test déjà existant');
        }
    } catch (error) {
        console.error('❌ Erreur création utilisateur de test:', error);
    }
}

// Créer l'utilisateur de test
await createTestUser();

// Afficher les statistiques
const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as any;
const bookCount = db.prepare('SELECT COUNT(*) as count FROM books').get() as any;

console.log(`\n📊 Statistiques :`);
console.log(`   - ${userCount.count} utilisateur(s)`);
console.log(`   - ${bookCount.count} livre(s)`);

console.log('\n✅ Base de données configurée avec succès !');
console.log('🎯 Status valides : "à lire", "en cours", "lu", "abandonné"');

db.close();