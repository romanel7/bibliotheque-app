import express from 'express';
import type { Request, Response } from 'express';
import sqlite3 from 'sqlite3';

const app = express();
const PORT = 3000;

// Ouvrir la base de données
const db = new sqlite3.Database('./bibliotheque.db');

app.use(express.json());

// Page d'accueil
app.get('/', (req: Request, res: Response) => {
  res.json({ message: "🚀 API Bibliothèque avec SQLite !" });
});

// API pour récupérer tous les livres
app.get('/api/livres', (req: Request, res: Response) => {
  db.all("SELECT * FROM books ORDER BY date_ajout DESC", [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// API pour ajouter un livre
app.post('/api/livres', (req: Request, res: Response) => {
  const { titre, auteur, note, status, memo } = req.body;
  
  db.run(
    "INSERT INTO books (titre, auteur, note, status, memo) VALUES (?, ?, ?, ?, ?)",
    [titre, auteur, note, status, memo],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ id: this.lastID, message: "Livre ajouté !" });
    }
  );
});

// Route de test pour ajouter un livre
app.get('/api/test-add', (req: Request, res: Response) => {
  db.run(
    "INSERT INTO books (titre, auteur, note, status, memo) VALUES (?, ?, ?, ?, ?)",
    ["Dune", "Frank Herbert", 5, "non_lu", "À lire absolument"],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ id: this.lastID, message: "Livre Dune ajouté !" });
    }
  );
});

app.listen(PORT, () => {
  console.log(`🚀 API Bibliothèque sur http://localhost:${PORT}`);
});