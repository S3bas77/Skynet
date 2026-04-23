import express, { Express, Request, Response, NextFunction } from 'express';
import cors, { CorsOptions } from 'cors';

/**
 * Configuración de CORS para permitir conexiones desde el frontend
 */
const corsOptions: CorsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept-Language'],
  maxAge: 86400, // 24 horas
};

/**
 * Middleware para manejar el idioma de la request basado en el header Accept-Language
 */
const languageMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  // Obtener el header Accept-Language
  const acceptLanguage = req.headers['accept-language'] || 'es';
  
  // Parsear el primer idioma disponible (formato: es-ES;q=0.9, en;q=0.8)
  const preferredLanguage = acceptLanguage
    .split(',')[0]
    .split('-')[0]
    .toLowerCase();

  // Asignar el idioma al objeto de request para uso en controladores
  (req as any).language = preferredLanguage || 'es';
  (req as any).acceptLanguage = acceptLanguage;

  next();
};

/**
 * Configura todos los middlewares de request básicos
 * @param app - Instancia de Express
 */
export const setupRequestMiddleware = (app: Express): void => {
  // Middleware de CORS
  app.use(cors(corsOptions));

  // Middleware para parsear JSON en el body de las requests
  app.use(express.json({ limit: '10mb' }));

  // Middleware para parsear URL-encoded data
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Middleware personalizado para manejo de idiomas
  app.use(languageMiddleware);

  // Middleware para permitir OPTIONS requests (usado por CORS)
  app.options('*', cors(corsOptions));
};

/**
 * Exportar middlewares individuales para uso granular opcional
 */
export { corsOptions, languageMiddleware };
