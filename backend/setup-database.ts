import sqlite3 from 'sqlite3';
import fs from 'fs';

console.log('🔄 Reset de la base de données...');

// Supprimer l'ancienne base si elle existe
if (fs.existsSync('./bibliotheque.db')) {
  fs.unlinkSync('./bibliotheque.db');
  console.log('✅ Ancienne base supprimée');
}

// Créer la nouvelle base de données
const db = new sqlite3.Database('./bibliotheque.db', (err) => {
  if (err) {
    console.error('❌ Erreur ouverture base:', err.message);
  } else {
    console.log('✅ Nouvelle base créée : bibliotheque.db');
  }
});

// Créer la table avec NOUVELLE STRUCTURE
db.serialize(() => {
  db.run(`
    CREATE TABLE books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titre TEXT NOT NULL,
      auteur TEXT NOT NULL,
      genre TEXT,
      isbn TEXT,
      note INTEGER CHECK(note >= 0 AND note <= 5),
      status TEXT CHECK(status IN ('non_lu', 'en_cours', 'lu', 'abandonne')),
      memo TEXT,
      image_url TEXT,
      date_lecture DATE,
      date_ajout DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('❌ Erreur création table:', err.message);
    } else {
      console.log('✅ Table "books" créée avec nouvelle structure');
    }
  });
  
  // Insérer données de test
  const stmt = db.prepare(`
    INSERT INTO books (titre, auteur, genre, isbn, note, status, memo, date_lecture) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  stmt.run(
    "Le Petit Prince", 
    "Antoine de Saint-Exupéry", 
    "Jeunesse", 
    "978-2070612758", 
    5, 
    "lu", 
    "Un classique magnifique sur l'amitié",
    "2024-01-15"
  );
  
  stmt.run(
    "1984", 
    "George Orwell", 
    "Science-Fiction", 
    "978-0451524935", 
    5, 
    "lu", 
    "Vision dystopique glaçante",
    "2024-02-20"
  );
  
  stmt.run(
    "Dune", 
    "Frank Herbert", 
    "Science-Fiction", 
    "978-0441172719", 
    4, 
    "en_cours", 
    "Univers complexe et fascinant",
    null
  );
  
  stmt.run(
    "Harry Potter à l'école des sorciers", 
    "J.K. Rowling", 
    "Fantasy", 
    "978-2070584628", 
    5, 
    "lu", 
    "Le début d'une saga légendaire",
    "2023-12-10"
  );
  
  stmt.run(
    "L'Étranger", 
    "Albert Camus", 
    "Roman", 
    null,
    3, 
    "non_lu", 
    "À lire pour le cours",
    null
  );
  
  stmt.finalize();
  
  console.log("✅ 5 livres de test ajoutés");
  
  db.close(() => {
    console.log('🚀 Base de données prête !');
  });
});