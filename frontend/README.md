# Skynet Frontend

Aplicación frontend del sistema **Skynet**, desarrollada con **React + Vite + TypeScript**.

Este proyecto corresponde al panel administrativo donde se gestionan usuarios, grupos, logs y funcionalidades del sistema. La arquitectura frontend está basada en componentes reutilizables, manejo de rutas protegidas y consumo de APIs REST mediante Axios.

---

# 🚀 Tecnologías Utilizadas

- React
- Vite
- TypeScript
- React Router DOM
- Axios
- Tailwind CSS
- Vitest
- Cypress
- ESLint

---

# ⚙️ Prerrequisitos

Antes de comenzar, asegúrate de tener instalado lo siguiente:

- **Node.js** y **npm**
  Descarga desde:
  https://nodejs.org/
  
- Backend de Skynet ejecutándose correctamente.
  

---

# 📥 Instalación y Configuración

## ✅ Clonar el Repositorio

```bash
git clone https://app.skynetupb.store/grupo-principal/skynet.git
cd skynet/frontend
```

---

## ✅ Configurar Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto:

```env
VITE_API_URL=http://localhost:3000/api
VITE_APP_NAME=Skynet
```

> Modifica las variables según tu entorno de desarrollo o despliegue.

---

## ✅ Instalar Dependencias

```bash
npm install
```

---

# 🛠️ Ejecución de la Aplicación

Para iniciar el servidor de desarrollo:

```bash
npm run dev
```

La aplicación estará disponible en:

```txt
http://localhost:5173
```

---

# 🧪 Pruebas Unitarias con Vitest

El proyecto utiliza **Vitest** para las pruebas unitarias de componentes y lógica de negocio.

## Ejecutar pruebas unitarias

```bash
npm run test:unit
```

## Ejecutar Vitest en modo watch

```bash
npm run test:watch
```

## Generar cobertura de pruebas

```bash
npm run test:coverage
```

---

# 🌐 Pruebas End-to-End (E2E) con Cypress

El proyecto utiliza **Cypress** para pruebas end-to-end sobre los flujos principales del sistema.

## Ejecutar pruebas E2E en entorno de desarrollo

```bash
npm run test:e2e:dev
```

Esto ejecuta Cypress utilizando el servidor de desarrollo de Vite.

---

## Ejecutar pruebas E2E sobre build de producción

Antes:

```bash
npm run build
```

Luego:

```bash
npm run test:e2e
```

Este enfoque es recomendado para entornos CI/CD y validaciones previas al despliegue.

---

# 📦 Build de Producción

Para generar la versión optimizada de producción:

```bash
npm run build
```

Los archivos generados estarán en:

```txt
dist/
```

---

# 🔍 Linter

El proyecto utiliza ESLint para mantener calidad y consistencia en el código.

## Ejecutar ESLint

```bash
npm run lint
```

---

# 📁 Estructura General del Proyecto

```txt
src/
.
├── App.tsx
├── assets
├── components
├── constants
├── helpers
├── hooks
├── i18n
├── index.css
├── main.tsx
├── pages
├── routes
├── services
├── store
├── styles
├── types
└── utils
```

---

# 👥 Equipo de Desarrollo

Proyecto desarrollado para la plataforma Skynet como parte de la implementación del sistema administrativo y de monitoreo.