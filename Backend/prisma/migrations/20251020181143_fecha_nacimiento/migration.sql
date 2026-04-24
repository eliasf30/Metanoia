/*
  Warnings:

  - You are about to drop the column `edad` on the `Usuario` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."Usuario" DROP COLUMN "edad",
ADD COLUMN     "fechaNacimiento" TIMESTAMP(3);
