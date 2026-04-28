import { hashPassword, verifyPassword } from '../../src/utils/password';

describe('Password Utils T024', () => {
  it('debería generar un hash y verificarlo correctamente', async () => {
    const password = 'test_password_123';
    const hash = await hashPassword(password);
    
    // El hash no debe ser igual a la contraseña plana
    expect(hash).not.toBe(password);
    
    // La verificación debe ser exitosa
    const isValid = await verifyPassword(password, hash);
    expect(isValid).toBe(true);
  });
});