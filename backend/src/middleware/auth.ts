import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();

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
    jwt.verify(token, process.env.JWT_SECRET as string, (err, user) => {
        if (err) {
            res.status(403).json({ error: 'Token invalide' });
            return;
        }
        req.user = user as UserPayload;
        // laisse passer la requete 
        next();
    });
};

// Export du secret pour utilisation ailleurs (login, etc.)
export const JWT_SECRET = process.env.JWT_SECRET as string;