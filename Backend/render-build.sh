#!/usr/bin/env bash
# exit on error
set -o errexit

# 1. Instalar dependencias
npm install

# 2. Generar Prisma
npx prisma generate

# 3. Instalar Chrome en una ruta específica dentro del proyecto
echo "Instalando Chrome..."
npx puppeteer browsers install chrome --path ./chrome-bin