import type { Response } from 'express';

export enum HttpStatusCode {
  OK = 200,
  CREATED = 201,
  NO_CONTENT = 204,
  BAD_REQUEST = 400,
  UNAUTHORIZED = 401,
  FORBIDDEN = 403,
  NOT_FOUND = 404,
  CONFLICT = 409,
  UNPROCESSABLE_ENTITY = 422,
  INTERNAL_SERVER_ERROR = 500,
}

export enum ErrorCode {
  USER_NOT_FOUND = 'USER_NOT_FOUND',
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  GROUP_NOT_FOUND = 'GROUP_NOT_FOUND',
  MEMBER_ALREADY_IN_GROUP = 'MEMBER_ALREADY_IN_GROUP',
  CANNOT_DELETE_GROUP_WITH_MEMBERS = 'CANNOT_DELETE_GROUP_WITH_MEMBERS',
  USER_BLOCKED = 'USER_BLOCKED',
  USER_DEACTIVATED = 'USER_DEACTIVATED',
  INVALID_PASSWORD = 'INVALID_PASSWORD',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  INSUFFICIENT_PERMISSIONS = 'INSUFFICIENT_PERMISSIONS',
  DUPLICATE_USERNAME = 'DUPLICATE_USERNAME',
  DUPLICATE_EMAIL = 'DUPLICATE_EMAIL',
}

export type MessageParams = Record<string, string | number>;

const RESPONSE_MESSAGES: Record<string, string> = {
  [HttpStatusCode.OK]: 'Operación completada correctamente',
  [HttpStatusCode.CREATED]: 'Recurso creado correctamente',
  [HttpStatusCode.NO_CONTENT]: 'No hay contenido para mostrar',
  [HttpStatusCode.BAD_REQUEST]: 'Solicitud incorrecta',
  [HttpStatusCode.UNAUTHORIZED]: 'No autorizado',
  [HttpStatusCode.FORBIDDEN]: 'Acceso prohibido',
  [HttpStatusCode.NOT_FOUND]: 'Recurso no encontrado',
  [HttpStatusCode.CONFLICT]: 'Conflicto de datos',
  [HttpStatusCode.UNPROCESSABLE_ENTITY]: 'No se pudo procesar la entidad',
  [HttpStatusCode.INTERNAL_SERVER_ERROR]: 'Error interno del servidor',

  [ErrorCode.USER_NOT_FOUND]: 'Usuario no encontrado',
  [ErrorCode.INVALID_CREDENTIALS]: 'Credenciales inválidas',
  [ErrorCode.GROUP_NOT_FOUND]: 'Grupo no existe',
  [ErrorCode.MEMBER_ALREADY_IN_GROUP]: 'Miembro ya existe en el grupo',
  [ErrorCode.CANNOT_DELETE_GROUP_WITH_MEMBERS]: 'No se puede eliminar el grupo porque aún tiene miembros',
  [ErrorCode.USER_BLOCKED]: 'Usuario bloqueado',
  [ErrorCode.USER_DEACTIVATED]: 'Usuario desactivado',
  [ErrorCode.INVALID_PASSWORD]: 'Contraseña incorrecta',
  [ErrorCode.TOKEN_EXPIRED]: 'Token expirado',
  [ErrorCode.INSUFFICIENT_PERMISSIONS]: 'Permisos insuficientes',
  [ErrorCode.DUPLICATE_USERNAME]: 'Nombre de usuario duplicado',
  [ErrorCode.DUPLICATE_EMAIL]: 'Email duplicado',
};

const formatMessage = (template: string, params?: MessageParams): string => {
  if (!params) {
    return template;
  }

  return template.replace(/\{([^}]+)\}/g, (match, key) => {
    if (params[key] === undefined) {
      return match;
    }
    return String(params[key]);
  });
};

const getResponseMessage = (keyOrMessage: string, params?: MessageParams): string => {
  const normalizedKey = String(keyOrMessage);
  const messageTemplate = RESPONSE_MESSAGES[normalizedKey] ?? normalizedKey;
  return formatMessage(messageTemplate, params);
};

const buildPayload = (
  success: boolean,
  data: unknown,
  message: string,
  code: number,
  extra?: Record<string, unknown>
): Record<string, unknown> => ({
  success,
  ...(data !== undefined ? { data } : {}),
  message,
  code,
  timestamp: new Date().toISOString(),
  ...extra,
});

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
    payload.errorCode = (error as any).code;
  }

  if ('messageKey' in error && typeof (error as any).messageKey === 'string') {
    payload.messageKey = (error as any).messageKey;
  }

  if ('details' in error && (error as any).details !== undefined) {
    payload.details = (error as any).details;
  }

  return Object.keys(payload).length > 0 ? payload : undefined;
};

const getErrorMessageFromServiceError = (error: unknown, params?: MessageParams): string => {
  if (typeof error !== 'object' || error === null) {
    return getResponseMessage(String(HttpStatusCode.INTERNAL_SERVER_ERROR));
  }

  const messageKey = 'messageKey' in error && typeof (error as any).messageKey === 'string'
    ? (error as any).messageKey
    : undefined;

  const code = 'code' in error && typeof (error as any).code === 'string'
    ? (error as any).code
    : undefined;

  const errorMessage = messageKey
    ? RESPONSE_MESSAGES[messageKey] ?? (typeof (error as any).message === 'string' ? (error as any).message : '')
    : code
      ? RESPONSE_MESSAGES[code] ?? (typeof (error as any).message === 'string' ? (error as any).message : '')
      : typeof (error as any).message === 'string'
        ? (error as any).message
        : '';

  return errorMessage || getResponseMessage(String(getStatusFromServiceError(error) ?? HttpStatusCode.INTERNAL_SERVER_ERROR));
};

export const sendSuccess = (
  res: Response,
  data: unknown,
  message?: string,
  status = HttpStatusCode.OK,
  params?: MessageParams
): Response => {
  const responseMessage = getResponseMessage(message ?? String(status), params);
  return res.status(status).json(buildPayload(true, data, responseMessage, status));
};

export const sendError = (
  res: Response,
  errorKeyOrMessage: string | Error,
  status = HttpStatusCode.BAD_REQUEST,
  meta?: unknown,
  params?: MessageParams
): Response => {
  let payloadStatus = status;
  let payloadMessage = getResponseMessage(String(HttpStatusCode.INTERNAL_SERVER_ERROR));
  let payloadErrors: unknown = meta;
  let extra: Record<string, unknown> | undefined;

  if (errorKeyOrMessage instanceof Error) {
    payloadStatus = getStatusFromServiceError(errorKeyOrMessage) ?? status;
    payloadMessage = getErrorMessageFromServiceError(errorKeyOrMessage, params);
    payloadErrors = getErrorPayloadFromServiceError(errorKeyOrMessage) ?? meta;
  } else {
    payloadMessage = getResponseMessage(errorKeyOrMessage, params);
  }

  if (typeof payloadErrors === 'object' && payloadErrors !== null) {
    extra = { errors: payloadErrors };
  }

  return res.status(payloadStatus).json(buildPayload(false, undefined, payloadMessage, payloadStatus, extra));
};

export const success = sendSuccess;
export const error = sendError;
