import jwt, { SignOptions, VerifyOptions } from 'jsonwebtoken';

/**
 * Interfaz para el payload del JWT
 */
export interface JwtPayload {
  userId: string;
  username: string;
  email: string;
  role: string;
  must_change_password: boolean;
}

/**
 * Interfaz para el token decodificado (sin verificación)
 */
export interface DecodedToken extends JwtPayload {
  iat: number;
  exp: number;
}

/**
 * Obtiene el secreto JWT desde las variables de entorno
 * @throws Error si JWT_SECRET no está definido
 */
function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not defined');
  }
  return secret;
}

/**
 * Genera un token JWT con los datos del usuario
 * @param payload - Datos del usuario para incluir en el token
 * @returns Token JWT firmado
 * @throws Error si JWT_SECRET no está definido
 */
export function generateToken(payload: JwtPayload): string {
  const secret = getJwtSecret();

  const options: SignOptions = {
    expiresIn: '8h',
    algorithm: 'HS256',
  };

  return jwt.sign(payload, secret, options);
}

/**
 * Verifica y decodifica un token JWT
 * @param token - Token JWT a verificar
 * @returns Payload decodificado si el token es válido
 * @throws Error si el token es inválido o JWT_SECRET no está definido
 */
export function verifyToken(token: string): DecodedToken {
  const secret = getJwtSecret();

  const options: VerifyOptions = {
    algorithms: ['HS256'],
  };

  return jwt.verify(token, secret, options) as DecodedToken;
}

/**
 * Decodifica un token JWT sin verificar la firma
 * Útil para obtener información del token sin validar
 * @param token - Token JWT a decodificar
 * @returns Payload decodificado (sin verificación)
 */
export function decodeToken(token: string): DecodedToken | null {
  const decoded = jwt.decode(token);
  return decoded as DecodedToken | null;
}