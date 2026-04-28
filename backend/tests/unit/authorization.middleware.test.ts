import { authorize } from '../../src/middleware/authorization.middleware';
import type { Request, Response, NextFunction } from 'express';

describe('authorization middleware', () => {
  test('allows access when role is permitted', () => {
    const req = { user: { id: '1', role: 'admin' } } as unknown as Request;
    const jsonMock = jest.fn();
    const statusMock = jest.fn().mockImplementation(() => ({ json: jsonMock }));
    const res = { status: statusMock } as unknown as Response;
    const next = jest.fn() as NextFunction;

    const mw = authorize('admin');
    mw(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(statusMock).not.toHaveBeenCalled();
  });

  test('returns 403 when role is not permitted', () => {
    const req = { user: { id: '2', role: 'student' } } as unknown as Request;
    const jsonMock = jest.fn();
    const statusMock = jest.fn().mockImplementation(() => ({ json: jsonMock }));
    const res = { status: statusMock } as unknown as Response;
    const next = jest.fn() as NextFunction;

    const mw = authorize('admin', 'teacher');
    mw(req, res, next);

    expect(statusMock).toHaveBeenCalledWith(403);
    expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
    expect(next).not.toHaveBeenCalled();
  });

  test('returns 401 when request.user is missing', () => {
    const req = {} as unknown as Request;
    const jsonMock = jest.fn();
    const statusMock = jest.fn().mockImplementation(() => ({ json: jsonMock }));
    const res = { status: statusMock } as unknown as Response;
    const next = jest.fn() as NextFunction;

    const mw = authorize('admin');
    mw(req, res, next);

    expect(statusMock).toHaveBeenCalledWith(401);
    expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
    expect(next).not.toHaveBeenCalled();
  });
});
