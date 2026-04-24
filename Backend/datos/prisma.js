import { PrismaClient } from "@prisma/client";

/**
 * INSTANCIA ÚNICA DE PRISMA
 * Optimizada para Render + Supabase (usando el puerto 6543 / PgBouncer)
 */
const prisma = new PrismaClient({
  log: ['error', 'warn'], // Muestra errores y advertencias en los logs de Render
  errorFormat: 'pretty',
});

// Ayuda a detectar si la base de datos se desconecta
prisma.$connect()
  .then(() => {
    console.log("✅ Conexión exitosa con la base de datos (Supabase)");
  })
  .catch((err) => {
    console.error("❌ Error conectando a la base de datos:", err.message);
  });

export default prisma;