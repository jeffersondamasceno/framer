-- AlterEnum
ALTER TYPE "UserRole" ADD VALUE 'administrador';

-- AlterTable
ALTER TABLE "users" ADD COLUMN "is_active" BOOLEAN NOT NULL DEFAULT true;

-- Contas que viraram moderadoras pelo antigo seletor de perfil voltam a ser compradoras.
-- Moderadores passam a ser criados apenas pelo administrador, com e-mail da empresa.
UPDATE "users"
SET "role" = 'comprador'
WHERE "role" = 'moderador'
  AND lower("email") NOT LIKE '%@framer.com';
