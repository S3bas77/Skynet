/// <reference types="jest" />
import { ServiceError } from '../../src/services/user.service';
import { error, success } from '../../src/utils/response';

const createMockResponse = () => {
  const res: any = {};
  res.status = jest.fn().mockImplementation((status: number) => {
    res.statusCode = status;
    return res;
  });
  res.json = jest.fn().mockImplementation((payload: unknown) => {
    res.body = payload;
    return res;
  });
  return res;
};

describe('response helpers', () => {
  it('should return success format with default status', () => {
    const res = createMockResponse();
    success(res, { id: '123' }, 'Operación correcta');

    expect((res as any).status).toHaveBeenCalledWith(200);
    expect((res as any).json).toHaveBeenCalledWith({
      success: true,
      data: { id: '123' },
      message: 'Operación correcta',
    });
  });

  it('should allow custom status in success', () => {
    const res = createMockResponse();
    success(res, { id: '123' }, 'Creado', 201);

    expect((res as any).status).toHaveBeenCalledWith(201);
    expect((res as any).json).toHaveBeenCalledWith({
      success: true,
      data: { id: '123' },
      message: 'Creado',
    });
  });

  it('should return error with free text message', () => {
    const res = createMockResponse();
    error(res, 'Texto libre de error');

    expect((res as any).status).toHaveBeenCalledWith(400);
    expect((res as any).json).toHaveBeenCalledWith({
      success: false,
      message: 'Texto libre de error',
    });
  });

  it('should return error with message key', () => {
    const res = createMockResponse();
    error(res, 'NOT_FOUND');

    expect((res as any).status).toHaveBeenCalledWith(400);
    expect((res as any).json).toHaveBeenCalledWith({
      success: false,
      message: 'Recurso no encontrado',
    });
  });

  it('should return ServiceError status and payload', () => {
    const res = createMockResponse();
    const serviceError = new ServiceError(404, 'USER_NOT_FOUND', 'NOT_FOUND', 'Usuario no encontrado');

    error(res, serviceError);

    expect((res as any).status).toHaveBeenCalledWith(404);
    expect((res as any).json).toHaveBeenCalledWith({
      success: false,
      message: 'Usuario no encontrado',
      errors: {
        code: 'USER_NOT_FOUND',
        messageKey: 'NOT_FOUND',
      },
    });
  });

  it('should map internal errors to 500', () => {
    const res = createMockResponse();
    error(res, new Error('boom'));

    expect((res as any).status).toHaveBeenCalledWith(500);
    expect((res as any).json).toHaveBeenCalledWith({
      success: false,
      message: 'Error interno del servidor',
    });
  });
});
