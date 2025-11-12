import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Créer une connexion unique à la base de données (singleton)
const db = new Database(join(__dirname, '..', '..', 'bibliotheque.db'));

// Activer les clés étrangères
db.exec('PRAGMA foreign_keys = ON');

console.log(' ✨ Connexion à la base de données établie  ✨');

export default db;