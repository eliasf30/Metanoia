-- CreateEnum
CREATE TYPE "public"."Rol" AS ENUM ('USUARIO', 'PSICOLOGO', 'ADMIN');

-- CreateTable
CREATE TABLE "public"."Usuario" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "apellido" TEXT NOT NULL,
    "nickname" TEXT,
    "email" TEXT NOT NULL,
    "emailVerificado" BOOLEAN NOT NULL DEFAULT false,
    "password" TEXT NOT NULL,
    "descripcion" TEXT,
    "avatar" TEXT,
    "usuarioAnonimo" BOOLEAN NOT NULL DEFAULT false,
    "edad" INTEGER,
    "genero" TEXT,
    "dni" INTEGER,
    "telefono" INTEGER,
    "matricula" INTEGER,
    "rol" "public"."Rol" NOT NULL DEFAULT 'USUARIO',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "public"."Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_dni_key" ON "public"."Usuario"("dni");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_matricula_key" ON "public"."Usuario"("matricula");
