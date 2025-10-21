import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Créer/ouvrir la base de données
const db = new Database(join(__dirname, 'bibliotheque.db'));

// Activer les clés étrangères
db.exec('PRAGMA foreign_keys = ON');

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

// Créer la table books avec référence à user_id
db.exec(`
    CREATE TABLE IF NOT EXISTS books (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        titre TEXT NOT NULL,
        auteur TEXT NOT NULL,
        genre TEXT,
        isbn TEXT,
        note INTEGER CHECK(note >= 0 AND note <= 5),
        
        status TEXT CHECK(status IN ('à lire', 'en cours', 'lu', 'abandonné')),
        memo TEXT,
        image_url TEXT,
        date_lecture DATE,
        date_ajout DATETIME DEFAULT CURRENT_TIMESTAMP,
        user_id INTEGER,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
`);

// Vérifier si la colonne user_id existe déjà
const columns = db.prepare("PRAGMA table_info(books)").all();
const hasUserId = columns.some((col: any) => col.name === 'user_id');

if (!hasUserId) {
    console.log('Ajout de la colonne user_id à la table books...');
    db.exec('ALTER TABLE books ADD COLUMN user_id INTEGER REFERENCES users(id)');
}

console.log('✅ Base de données configurée avec succès !');
console.log('Tables créées : users, books (avec user_id)');

// Créer un utilisateur de test (optionnel)
import bcrypt from 'bcrypt';

async function createTestUser() {
    try {
        const hashedPassword = await bcrypt.hash('password123', 10);
        
        const stmt = db.prepare(`
            INSERT OR IGNORE INTO users (username, email, password) 
            VALUES (?, ?, ?)
        `);
        
        stmt.run('testuser', 'test@example.com', hashedPassword);
        console.log('👤 Utilisateur de test créé : testuser / password123');
    } catch (error) {
        console.log('Utilisateur de test déjà existant ou erreur :', error);
    }
}

// Créer l'utilisateur de test
await createTestUser();

// Afficher les statistiques
const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as any;
const bookCount = db.prepare('SELECT COUNT(*) as count FROM books').get() as any;

console.log(`📊 Statistiques :`);
console.log(`   - ${userCount.count} utilisateur(s)`);
console.log(`   - ${bookCount.count} livre(s)`);

db.close();