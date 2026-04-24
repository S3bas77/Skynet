# SkyNet Backend

## Endpoint de registro

### POST /api/auth/register

Crea una cuenta nueva, valida datos de entrada, almacena la contrasena hasheada y devuelve token JWT.

Request body:

```json
{
	"email": "nuevo@universidad.edu",
	"password": "password123",
	"role": "student"
}
```

Respuesta exitosa (201):

```json
{
	"success": true,
	"data": {
		"id": "uuid",
		"email": "nuevo@universidad.edu",
		"role": "student",
		"token": "jwt-token"
	},
	"message": "Usuario registrado correctamente"
}
```

Errores comunes:

- 400: correo invalido, password con menos de 8 caracteres o campos requeridos faltantes.
- 409: correo ya registrado.

## Variables de entorno

- DATABASE_URL: conexion PostgreSQL para Prisma.
- JWT_SECRET: secreto de firma para tokens JWT.