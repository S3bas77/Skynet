import type { Response } from 'express';

export const DEFAULT_MESSAGES: Record<string, string> = {
  NOT_FOUND: 'Recurso no encontrado',
  UNAUTHORIZED: 'No autorizado',
  FORBIDDEN: 'Acceso prohibido',
  CONFLICT: 'Conflicto de datos',
  VALIDATION_ERROR: 'Error de validación',
  BAD_REQUEST: 'Solicitud incorrecta',
  UNEXPECTED_ERROR: 'Ocurrió un error inesperado',
};

const DEFAULT_INTERNAL_ERROR_MESSAGE = 'Error interno del servidor';

const isMessageKey = (value: string): boolean => /^[A-Z0-9_]+$/.test(value);

const getMessageFromKey = (key: string): string => {
  return DEFAULT_MESSAGES[key] || key;
};

const getStatusFromServiceError = (error: unknown): number | null => {
  if (typeof error !== 'object' || error === null) {
    return null;
  }

  if ('status' in error && typeof (error as any).status === 'number') {
    return (error as any).status;
  }

  if ('statusCode' in error && typeof (error as any).statusCode === 'number') {
    return (error as any).statusCode;
  }

  return null;
};

const isServiceErrorLike = (error: unknown): boolean => {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  return (
    'status' in error ||
    'statusCode' in error ||
    ('name' in error && (error as any).name === 'ServiceError')
  );
};

const getErrorPayloadFromServiceError = (error: unknown): Record<string, unknown> | undefined => {
  if (typeof error !== 'object' || error === null) {
    return undefined;
  }

  const payload: Record<string, unknown> = {};
  if ('code' in error && typeof (error as any).code === 'string') {
    payload.code = (error as any).code;
  }

  if ('messageKey' in error && typeof (error as any).messageKey === 'string') {
    payload.messageKey = (error as any).messageKey;
  }

  if ('details' in error && (error as any).details !== undefined) {
    payload.details = (error as any).details;
  }

  return Object.keys(payload).length > 0 ? payload : undefined;
};

const mapServiceErrorToResponse = (error: unknown) => {
  const status = getStatusFromServiceError(error) ?? 500;
  const isServiceError = isServiceErrorLike(error);

  let message = DEFAULT_INTERNAL_ERROR_MESSAGE;

  if (isServiceError && typeof error === 'object' && error !== null) {
    // Prefer mapping by `code` if present and known in our catalog
    if ('code' in error && typeof (error as any).code === 'string') {
      const code = (error as any).code as string;
      if (DEFAULT_MESSAGES[code]) {
        message = DEFAULT_MESSAGES[code];
      }
    }

    // Fallback to explicit message property (ServiceError.message is usually localized)
    if (message === DEFAULT_INTERNAL_ERROR_MESSAGE && 'message' in error && typeof (error as any).message === 'string') {
      message = (error as any).message;
    }
  }

  const errors = getErrorPayloadFromServiceError(error);

  return { status, message, errors };
};

/**
 * Helper para respuestas exitosas.
 *
 * Ejemplo de uso con authController.register:
 * ```ts
 * import { success, error } from '../utils/response';
 *
 * export const register = async (req: Request, res: Response) => {
 *   try {
 *     const user = await authService.register(req.body);
 *     return success(res, user, 'Usuario registrado correctamente', 201);
 *   } catch (err) {
 *     return error(res, err);
 *   }
 * };
 * ```
 */
export const success = (
  res: Response,
  data: unknown,
  message?: string,
  status = 200
): Response => {
  const payload: Record<string, unknown> = {
    success: true,
  };

  if (data !== undefined) {
    payload.data = data;
  }

  if (message) {
    payload.message = message;
  }

  return res.status(status).json(payload);
};

/**
 * Helper para respuestas de error.
 */
export const error = (
  res: Response,
  errorKeyOrMessage: string | Error,
  status = 400,
  meta?: unknown
): Response => {
  let payloadStatus = status;
  let payloadMessage = DEFAULT_INTERNAL_ERROR_MESSAGE;
  let payloadErrors: unknown = meta;

  if (errorKeyOrMessage instanceof Error) {
    const mapped = mapServiceErrorToResponse(errorKeyOrMessage);
    payloadStatus = mapped.status;
    payloadMessage = mapped.message || DEFAULT_INTERNAL_ERROR_MESSAGE;
    payloadErrors = mapped.errors ?? meta;
  } else if (typeof errorKeyOrMessage === 'string') {
    if (isMessageKey(errorKeyOrMessage)) {
      payloadMessage = getMessageFromKey(errorKeyOrMessage);
    } else {
      payloadMessage = errorKeyOrMessage;
    }
  }

  return res.status(payloadStatus).json({
    success: false,
    message: payloadMessage,
    ...(payloadErrors !== undefined ? { errors: payloadErrors } : {}),
  });
};
