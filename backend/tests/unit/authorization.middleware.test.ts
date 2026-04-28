/// <reference types="jest" />
import { authorize } from '../../src/middleware/authorization.middleware';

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

describe('authorize middleware', () => {
  it('allows access when user role is permitted', () => {
    const req: any = { user: { id: '1', role: 'admin' } };
    const res = createMockResponse();
    const next = jest.fn();

    const mw = authorize('admin');
    mw(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('returns 403 when role is not permitted', () => {
    const req: any = { user: { id: '2', role: 'student' } };
    const res = createMockResponse();
    const next = jest.fn();

    const mw = authorize('admin', 'teacher');
    mw(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Acceso prohibido' });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when request.user is absent', () => {
    const req: any = {}; // no user
    const res = createMockResponse();
    const next = jest.fn();

    const mw = authorize('admin');
    mw(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: 'No autorizado' });
    expect(next).not.toHaveBeenCalled();
  });
});
