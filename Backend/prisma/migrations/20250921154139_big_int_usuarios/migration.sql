/*
  Warnings:

  - Made the column `matricula` on table `Usuario` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "public"."Usuario" ALTER COLUMN "dni" SET DATA TYPE BIGINT,
ALTER COLUMN "telefono" SET DATA TYPE BIGINT,
ALTER COLUMN "matricula" SET NOT NULL,
ALTER COLUMN "matricula" SET DATA TYPE BIGINT;
