# Skynet Frontend

Aplicación frontend del sistema Skynet, desarrollada con React + Vite + TypeScript.

Este proyecto corresponde al panel administrativo donde se gestionan usuarios, grupos, logs y funcionalidades del sistema.

---

## Prerrequisitos

Antes de iniciar, asegúrate de tener instalado:

- Node.js
- npm

---

## Instalación

```bash
npm install
```

---

## Variables de entorno

El proyecto utiliza variables de entorno de Vite, por lo que deben iniciar con el prefijo `VITE_`.

Crear un archivo `.env.local` en la raíz del proyecto copiando como base el archivo `.env.example`:

```bash
cp .env.example .env.local
```

Ejemplo de variables:

```env
VITE_API_URL=http://localhost:4000/api
VITE_APP_TITLE=SkyNet App
VITE_FEATURE_FLAG_EXAMPLE=false
```

Nota: no se deben subir archivos `.env` ni `.env.local` al repositorio.

---

## Ejecución del proyecto

Para iniciar la aplicación en modo desarrollo:

```bash
npm run dev
```

La aplicación se ejecuta normalmente en:

```
http://localhost:5173
```

Se recomienda verificar el puerto en la terminal, ya que puede cambiar si está ocupado.

---

## Testing

Para ejecutar los tests unitarios:

```bash
npm test
```

---

## Estructura del proyecto

Estructura básica dentro de `src/`:

```
src/
  routes/
  services/
  store/
  styles/
  types/
  utils/
  tests/
```

---

## Flujo básico de la aplicación

El flujo principal del sistema es el siguiente:

1. Usuario inicia sesión (login)
2. Accede al dashboard
3. Visualiza información general del sistema
4. Navega a módulos (usuarios, grupos, logs, etc.)
5. Realiza acciones según permisos

---

## Dependencias y versionamiento

Las dependencias están definidas en `package.json` con versiones específicas para evitar incompatibilidades.

Para revisar dependencias desactualizadas:

```bash
npm outdated
```

Para actualizar dependencias:

```bash
npm update
```

---

## Notas

- Asegurarse de tener el backend corriendo antes de consumir APIs.
- Usar `.env.example` como referencia para configurar el entorno local.
- Mantener consistencia en la estructura del proyecto.
- No subir archivos `.env` al repositorio.