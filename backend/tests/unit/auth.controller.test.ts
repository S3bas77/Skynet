import { login } from '../../src/controllers/auth.controller';
import * as authService from '../../src/services/auth.service';

jest.mock('../../src/services/auth.service');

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

describe('auth controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 400 when email or password is missing', async () => {
    const req = {
      body: {},
    } as any;
    const res = createMockResponse();

    await login(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'El correo electrónico y la contraseña son obligatorios.',
    });
    expect(authService.login).not.toHaveBeenCalled();
  });
});
