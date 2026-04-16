# Branching Strategy

## Ramas principales

- **main**: rama de producción, protegida
- **develop**: rama de integración, protegida

## Ramas de trabajo

- **feature/***: nuevas funcionalidades, se crean desde `develop`
- **hotfix/***: correcciones urgentes, se crean desde `main`

## Flujo de trabajo
feature/* → develop → main

## Reglas

- Todo merge a `main` requiere aprobación de un **Maintainer**
- No se permite **push directo** a `main` ni a `develop`
- Toda nueva funcionalidad debe ir en una rama `feature/`