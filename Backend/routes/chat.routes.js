import express from "express";
import { PrismaClient } from "@prisma/client";
import { verificarToken } from "../middlewares/verificarToken.js";
import { verificarNoBloqueado } from "../middlewares/verificarNoBloqueado.js"; // 🔒 NUEVO

const router = express.Router();
const prisma = new PrismaClient();

/**
 * 📜 Obtener lista de chats del usuario
 */
router.get("/:usuarioId", verificarToken, async (req, res) => {
  const usuarioId = parseInt(req.params.usuarioId);

  if (req.usuario.id !== usuarioId) {
    return res.status(403).json({ error: "No tenés permiso para ver estos chats" });
  }

  try {
    const mensajes = await prisma.mensaje.findMany({
      where: {
        OR: [{ emisorId: usuarioId }, { receptorId: usuarioId }],
      },
      include: {
        emisor: {
          select: { id: true, nombre: true, apellido: true, avatar: true },
        },
        receptor: {
          select: { id: true, nombre: true, apellido: true, avatar: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const chatsMap = new Map();
    for (const msg of mensajes) {
      const otro = msg.emisorId === usuarioId ? msg.receptor : msg.emisor;
      if (!chatsMap.has(otro.id)) {
        chatsMap.set(otro.id, {
          id: otro.id,
          nombre: otro.nombre,
          apellido: otro.apellido,
          avatar: otro.avatar,
          ultimoMensaje: {
            contenido: msg.contenido,
            emisorId: msg.emisorId,
            createdAt: msg.createdAt,
          },
        });
      }
    }

    res.json(Array.from(chatsMap.values()));
  } catch (error) {
    console.error("Error al obtener lista de chats:", error);
    res.status(500).json({ error: "Error al obtener los chats" });
  }
});

/**
 * 💬 Obtener mensajes entre dos usuarios
 * Soporta ?desde=ISO_DATE para traer solo mensajes nuevos (reduce polling)
 */
router.get("/mensajes/:usuarioId/:otroUsuarioId", verificarToken, async (req, res) => {
  const usuarioId = parseInt(req.params.usuarioId);
  const otroUsuarioId = parseInt(req.params.otroUsuarioId);
  const { desde } = req.query;

  if (req.usuario.id !== usuarioId) {
    return res.status(403).json({ error: "No tenés permiso para ver estos mensajes" });
  }

  try {
    const where = {
      OR: [
        { emisorId: usuarioId, receptorId: otroUsuarioId },
        { emisorId: otroUsuarioId, receptorId: usuarioId },
      ],
    };

    if (desde) {
      where.createdAt = { gt: new Date(desde) };
    }

    const mensajes = await prisma.mensaje.findMany({
      where,
      orderBy: { createdAt: "asc" },
    });

    res.json(mensajes);
  } catch (error) {
    console.error("Error al obtener mensajes:", error);
    res.status(500).json({ error: "Error al obtener los mensajes" });
  }
});

/**
 * 📨 Guardar mensaje nuevo
 * 🔒 verificarNoBloqueado: un usuario bloqueado no puede enviar mensajes
 */
router.post("/", verificarToken, verificarNoBloqueado, async (req, res) => {
  const { emisorId, receptorId, contenido } = req.body;

  if (!emisorId || !receptorId || !contenido) {
    return res.status(400).json({ error: "Faltan campos requeridos" });
  }

  if (req.usuario.id !== emisorId) {
    return res.status(403).json({ error: "No podés enviar mensajes en nombre de otro usuario" });
  }

  try {
    const mensaje = await prisma.mensaje.create({
      data: { emisorId, receptorId, contenido },
    });
    res.json(mensaje);
  } catch (error) {
    console.error("Error al guardar mensaje:", error);
    res.status(500).json({ error: "Error al guardar el mensaje" });
  }
});

export default router;