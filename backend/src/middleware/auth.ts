import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = 'la_cles_super_super_super_secrete_a_changer'; // la mettre dans une variable d’environnement : .env 

// Interface pour TypeScript
export interface UserPayload {
    id: number;
    username: string;
    email: string;
}

// Extension du type Request pour inclure user
export interface AuthRequest extends Request {
    user?: UserPayload;
}

// Middleware d'authentification
export const authenticateToken = (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): void => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Format: Bearer TOKEN

    if (!token) {
        res.status(401).json({ error: 'Token manquant' });
        return;
    }

    // Vérifier le token
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            res.status(403).json({ error: 'Token invalide' });
            return;
        }
        req.user = user as UserPayload;
        // laisse passer la requete 
        next();
    });
};

export { JWT_SECRET };