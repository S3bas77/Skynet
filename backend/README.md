# SkyNet Backend

## 🚀 Setup del Proyecto

### 📦 1. Levantar Docker Compose

Asegúrate de tener instalado:
- Docker
- Docker Compose

Luego ejecuta desde la carpeta raiz del proyecto `/`:

```bash
docker compose up -d
````

Esto levantará los servicios definidos en tu `docker-compose.yml` (por ejemplo: base de datos).

Para verificar:

```bash
docker ps
```

---

### 🔧 2. Instalar dependencias

Dentro de la carpeta `/backend`:

```bash
npm install
```

---

### ⚙️ 3. Configurar variables de entorno

Crea un archivo `.env` en la carpeta `/backend`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/DB_NAME"
```


---

### 🗄️ 4. Ejecutar migraciones con Prisma

Genera el cliente de Prisma desde la carpet `/backend`:

```bash
npx prisma generate
```

Ejecuta las migraciones:

```bash
npx prisma migrate dev
```

Esto:

* Crea la base de datos
* Aplica migraciones
* Actualiza el cliente Prisma

---

### 🌱 5. Ejecutar seeds

Desde la carpeta `/backend`

```bash
npx prisma db seed
```




---

### 💡 Notas útiles

#### Crear una nueva migración

```bash
npx prisma migrate dev --name nombre_cambio
```

#### Resetear la base de datos

```bash
npx prisma migrate reset
```

---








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