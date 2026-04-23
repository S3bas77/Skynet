import express, { Express, Request, Response, NextFunction } from 'express';
import cors, { CorsOptions } from 'cors';

interface LanguageRequest extends Request {
  language?: string;
  acceptLanguage?: string | string[];
}

/**
 * Configuración de CORS para permitir conexiones desde el frontend
 */
const corsOptions: CorsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept-Language'],
  maxAge: 86400,
};

/**
 * Middleware para manejar el idioma de la request basado en el header Accept-Language
 */
const languageMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const acceptLanguage = req.headers['accept-language'] || 'es';

  const preferredLanguage = acceptLanguage
    .toString()
    .split(',')[0]
    .split('-')[0]
    .toLowerCase();

  const customReq = req as LanguageRequest;
  customReq.language = preferredLanguage || 'es';
  customReq.acceptLanguage = acceptLanguage;

  next();
};

/**
 * Configura todos los middlewares de request básicos
 * @param app - Instancia de Express
 */
export const setupRequestMiddleware = (app: Express): void => {
  app.use(cors(corsOptions));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(languageMiddleware);
  app.options('*', cors(corsOptions));
};

/**
 * Exportar middlewares individuales para uso granular opcional
 */
export { corsOptions, languageMiddleware };