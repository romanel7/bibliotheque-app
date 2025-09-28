import sqlite3 from 'sqlite3';

console.log('Création de la base de données...');

// Créer la base de données
const db = new sqlite3.Database('./bibliotheque.db', (err) => {
  if (err) {
    console.error('Erreur ouverture base:', err.message);
  } else {
    console.log('Base de données créée : bibliotheque.db');
  }
});

// Créer la table et insérer des données
db.serialize(() => {
  // Créer la table
  db.run(`
    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titre TEXT NOT NULL,
      auteur TEXT NOT NULL,
      note INTEGER CHECK(note >= 1 AND note <= 5),
      status TEXT DEFAULT 'non_lu',
      memo TEXT,
      date_ajout DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Erreur création table:', err.message);
    } else {
      console.log('Table "books" créée');
    }
  });
  
  // Insérer des données de test
  const stmt = db.prepare(`
    INSERT INTO books (titre, auteur, note, status, memo) 
    VALUES (?, ?, ?, ?, ?)
  `);
  
  stmt.run("Le Petit Prince", "Saint-Exupéry", 5, "lu", "Magnifique conte philosophique");
  stmt.run("1984", "Orwell", 4, "lu", "Dystopie marquante");
  stmt.run("Harry Potter", "J.K. Rowling", 5, "en_cours", "Relis pour la 3e fois");
  stmt.finalize();
  
  console.log("Livres de test ajoutés");
  
  // Fermer la connexion
  db.close(() => {
    console.log('Base de données fermée');
  });
});