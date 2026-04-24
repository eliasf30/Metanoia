import express from "express";
import prisma from "../datos/prisma.js";
import { verificarToken } from "../middlewares/verificarToken.js";
import { verificarNoBloqueado } from "../middlewares/verificarNoBloqueado.js";
import multer from "multer";
import path from "path";
import { createClient } from "@supabase/supabase-js";
import { enviarMailAlerta } from "../utils/correo.js";
import {
  moderarPublicacion,
  moderarComentario,
} from "../middlewares/moderacionMiddleware.js";

const router = express.Router();

// ── Supabase ──────────────────────────────────────────────────────────────────
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);
const BUCKET = process.env.SUPABASE_BUCKET_RECURSOS || "recursos";

// ── Multer en memoria (no disco) ──────────────────────────────────────────────
const upload = multer({ storage: multer.memoryStorage() });

// ── Sube imagen a Supabase y devuelve URL pública ─────────────────────────────
async function subirImagenASupabase(file) {
  const ext      = path.extname(file.originalname);
  const fileName = `publicaciones/${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(fileName, file.buffer, { contentType: file.mimetype, upsert: false });
  if (error) throw error;
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(fileName);
  return data.publicUrl;
}

// ── Elimina imagen de Supabase dado su URL pública ────────────────────────────
async function eliminarImagenDeSupabase(url) {
  if (!url || !url.startsWith("http")) return;
  try {
    const bucketPrefix = `/object/public/${BUCKET}/`;
    const idx = url.indexOf(bucketPrefix);
    if (idx === -1) return;
    const filePath = url.slice(idx + bucketPrefix.length);
    await supabase.storage.from(BUCKET).remove([filePath]);
  } catch (e) {
    console.warn("No se pudo eliminar imagen de Supabase:", e.message);
  }
}

// ============================================================
// POST / — Crear publicación (psicólogos y admins)
// ============================================================
router.post(
  "/",
  verificarToken,
  verificarNoBloqueado,
  upload.single("imagen"),
  moderarPublicacion,
  async (req, res) => {
    try {
      const { contenido, emocionPrincipal, emocionesSecundarias, titulo } = req.body;
      const imagenUrl = req.file ? await subirImagenASupabase(req.file) : null;

      if (!["PSICOLOGO", "ADMIN"].includes(req.usuario.rol)) {
        return res.status(403).json({ mensaje: "Solo psicólogos o admins pueden publicar" });
      }

      const nuevaPublicacion = await prisma.post.create({
        data: {
          contenido,
          titulo,
          imagenUrl,
          emocionPrincipal,
          emocionesSecundarias: emocionesSecundarias ? JSON.parse(emocionesSecundarias) : [],
          autorId: req.usuario.id,
        },
      });

      res.status(201).json(nuevaPublicacion);
    } catch (error) {
      console.error("Error al crear publicación:", error);
      res.status(500).json({ mensaje: "Error al crear la publicación", error: error.message });
    }
  }
);

// ============================================================
// GET /usuario/:usuarioId
// ============================================================
router.get("/usuario/:usuarioId", verificarToken, async (req, res) => {
  try {
    const usuarioId = parseInt(req.params.usuarioId);
    if (isNaN(usuarioId)) return res.status(400).json({ mensaje: "ID inválido" });

    const publicaciones = await prisma.post.findMany({
      where: { autorId: usuarioId },
      include: {
        autor: { select: { id: true, nombre: true, apellido: true, avatar: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return res.status(200).json(publicaciones);
  } catch (error) {
    console.error("Error al obtener publicaciones del perfil:", error);
    return res.status(500).json({ error: "Error al obtener publicaciones del perfil" });
  }
});

// ============================================================
// GET /:comentarioId/publicacion
// ============================================================
router.get("/:comentarioId/publicacion", async (req, res) => {
  try {
    const comentario = await prisma.comentario.findUnique({
      where: { id: parseInt(req.params.comentarioId) },
      select: { postId: true },
    });
    if (!comentario) return res.status(404).json({ error: "Comentario no encontrado" });
    res.json({ postId: comentario.postId });
  } catch (error) {
    console.error("Error al obtener la publicación del comentario:", error);
    res.status(500).json({ error: "Error al obtener la publicación" });
  }
});

// ============================================================
// GET /:postId/likes
// ============================================================
router.get("/:postId/likes", verificarToken, async (req, res) => {
  try {
    const postId     = parseInt(req.params.postId);
    const usuarioId  = req.usuario.id;
    const totalLikes = await prisma.like.count({ where: { postId } });
    const userLike   = await prisma.like.findFirst({ where: { postId, usuarioId } });
    res.json({ totalLikes, likedByUser: !!userLike });
  } catch (error) {
    console.error("Error al obtener likes:", error);
    res.status(500).json({ mensaje: "Error al obtener likes" });
  }
});

// ============================================================
// GET / — Feed
// ============================================================
router.get("/", verificarToken, async (req, res) => {
  try {
    const publicaciones = await prisma.post.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        autor: {
          select: { id: true, nombre: true, apellido: true, avatar: true, rol: true, nickname: true },
        },
        Comentario: {
          include: {
            autor: { select: { id: true, nombre: true, apellido: true, avatar: true, nickname: true } },
          },
        },
        Like: true,
      },
    });
    res.json(publicaciones);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al obtener publicaciones", error: error.message });
  }
});

// ============================================================
// GET /:id — Detalle con respuestas privadas y filtro oculto
// ============================================================
router.get("/:id", verificarToken, async (req, res) => {
  const { id } = req.params;

  try {
    const publicacion = await prisma.post.findUnique({
      where: { id: Number(id) },
      include: {
        autor: {
          select: { id: true, nombre: true, apellido: true, avatar: true, rol: true, nickname: true, usuarioAnonimo: true },
        },
        Comentario: {
          include: {
            autor: {
              select: { id: true, nombre: true, apellido: true, avatar: true, nickname: true, usuarioAnonimo: true },
            },
            RespuestaPrivada: {
              include: {
                autor: { select: { id: true, nombre: true, apellido: true, avatar: true, rol: true } },
              },
              orderBy: { createdAt: "asc" },
            },
          },
          orderBy: { createdAt: "asc" },
        },
        Like: true,
      },
    });

    if (!publicacion) return res.status(404).json({ mensaje: "Publicación no encontrada" });

    const esProfesional = ["ADMIN", "PSICOLOGO"].includes(req.usuario.rol);
    const usuarioId     = req.usuario.id;

    const publicacionFiltrada = {
      ...publicacion,
      Comentario: publicacion.Comentario
        .filter((com) => esProfesional || !com.oculto || com.autorId === usuarioId)
        .map((com) => ({
          ...com,
          RespuestaPrivada: esProfesional
            ? com.RespuestaPrivada
            : com.autorId === usuarioId
            ? com.RespuestaPrivada
            : [],
        })),
    };

    res.json(publicacionFiltrada);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al obtener publicación", error: error.message });
  }
});

// ============================================================
// PUT /:id — Editar publicación (cualquier autor o admin)
// ============================================================
router.put("/:id", verificarToken, verificarNoBloqueado, upload.single("imagen"), async (req, res) => {
  const { titulo, contenido, eliminarImagen } = req.body;

  try {
    const publicacion = await prisma.post.findUnique({ where: { id: Number(req.params.id) } });
    if (!publicacion) return res.status(404).json({ error: "Publicación no encontrada" });

    if (publicacion.autorId !== req.usuario.id && req.usuario.rol !== "ADMIN") {
      return res.status(403).json({ error: "No autorizado para editar" });
    }

    let imagenUrl = publicacion.imagenUrl;
    if (eliminarImagen === "true") {
      await eliminarImagenDeSupabase(imagenUrl);
      imagenUrl = null;
    }
    if (req.file) {
      await eliminarImagenDeSupabase(imagenUrl);
      imagenUrl = await subirImagenASupabase(req.file);
    }

    const actualizada = await prisma.post.update({
      where: { id: Number(req.params.id) },
      data: {
        titulo:    titulo?.trim()    || publicacion.titulo,
        contenido: contenido?.trim() || publicacion.contenido,
        imagenUrl,
      },
    });

    res.json(actualizada);
  } catch (error) {
    console.error("Error al editar publicación:", error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// POST /:postId/comentarios — Crear comentario
// ============================================================
router.post(
  "/:postId/comentarios",
  verificarToken,
  verificarNoBloqueado,
  moderarComentario,
  async (req, res) => {
    const { postId } = req.params;
    const { contenido, anonimo } = req.body;

    try {
      const publicacion = await prisma.post.findUnique({ where: { id: Number(postId) } });
      if (!publicacion) return res.status(404).json({ mensaje: "Publicación no encontrada" });

      const { tieneRiesgo } = await import("../middlewares/moderacionMiddleware.js");
      const riesgo = await tieneRiesgo(contenido);

      const nuevoComentario = await prisma.comentario.create({
        data: {
          contenido,
          anonimo: anonimo || false,
          oculto:  riesgo,
          autorId: req.usuario.id,
          postId:  Number(postId),
        },
        include: {
          autor: {
            select: { id: true, nombre: true, apellido: true, avatar: true, nickname: true, email: true },
          },
        },
      });

      if (riesgo) {
        console.warn("⚠️ Comentario con riesgo — oculto automáticamente y alerta generada");
        await prisma.alerta.create({
          data: {
            usuarioId:    req.usuario.id,
            comentarioId: nuevoComentario.id,
            nombre:       req.usuario.nombre,
            apellido:     req.usuario.apellido,
            contenido:    nuevoComentario.contenido,
          },
        });

        if (nuevoComentario.autor.email) {
          await enviarMailAlerta(nuevoComentario.autor.email);
        }
      }

      res.status(201).json(nuevoComentario);
    } catch (error) {
      console.error("Error al crear comentario:", error);
      res.status(500).json({ mensaje: "Error al crear comentario", error: error.message });
    }
  }
);

// ============================================================
// PUT /comentarios/:id — Editar comentario (autor o admin)
// ============================================================
router.put("/comentarios/:id", verificarToken, verificarNoBloqueado, async (req, res) => {
  const comentarioId = parseInt(req.params.id);
  const { contenido } = req.body;

  if (!contenido?.trim()) {
    return res.status(400).json({ error: "El contenido no puede estar vacío" });
  }

  try {
    const comentario = await prisma.comentario.findUnique({ where: { id: comentarioId } });
    if (!comentario) return res.status(404).json({ error: "Comentario no encontrado" });

    if (comentario.autorId !== req.usuario.id && req.usuario.rol !== "ADMIN") {
      return res.status(403).json({ error: "No autorizado" });
    }

    const actualizado = await prisma.comentario.update({
      where: { id: comentarioId },
      data:  { contenido: contenido.trim() },
    });

    res.json(actualizado);
  } catch (error) {
    console.error("Error al editar comentario:", error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// PUT /comentarios/:id/visibilidad — Ocultar/mostrar comentario
// Solo ADMIN y PSICOLOGO. Body: { oculto: boolean }
// ── Si se oculta manualmente, crea alerta si no existe una pendiente ──
// ============================================================
router.put("/comentarios/:id/visibilidad", verificarToken, async (req, res) => {
  if (!["ADMIN", "PSICOLOGO"].includes(req.usuario.rol)) {
    return res.status(403).json({ error: "No autorizado" });
  }

  const comentarioId = parseInt(req.params.id);
  const { oculto }   = req.body;

  try {
    const comentario = await prisma.comentario.findUnique({
      where: { id: comentarioId },
      include: { autor: { select: { id: true, nombre: true, apellido: true, email: true } } },
    });
    if (!comentario) return res.status(404).json({ error: "Comentario no encontrado" });

    const nuevoEstado = typeof oculto === "boolean" ? oculto : !comentario.oculto;

    const actualizado = await prisma.comentario.update({
      where: { id: comentarioId },
      data:  { oculto: nuevoEstado },
    });

    // ── Si se está OCULTANDO, crear alerta si no hay una pendiente para este comentario ──
    if (nuevoEstado === true) {
      const alertaExistente = await prisma.alerta.findFirst({
        where: {
          comentarioId,
          estado: "PENDIENTE",
        },
      });

      if (!alertaExistente) {
        await prisma.alerta.create({
          data: {
            usuarioId:    comentario.autor.id,
            comentarioId: comentario.id,
            nombre:       comentario.autor.nombre,
            apellido:     comentario.autor.apellido,
            contenido:    comentario.contenido,
          },
        });
        console.log(`🚨 Alerta creada por ocultamiento manual del comentario ${comentarioId}`);

        // Enviar mail de alerta al autor del comentario
        if (comentario.autor.email) {
          await enviarMailAlerta(comentario.autor.email).catch((e) =>
            console.warn("No se pudo enviar mail de alerta:", e.message)
          );
        }
      }
    }

    res.json(actualizado);
  } catch (error) {
    console.error("Error al cambiar visibilidad:", error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// POST /:postId/like
// ============================================================
router.post("/:postId/like", verificarToken, verificarNoBloqueado, async (req, res) => {
  const postId    = parseInt(req.params.postId);
  const usuarioId = req.usuario.id;

  try {
    const resultado = await prisma.$transaction(async (tx) => {
      const likeExistente = await tx.like.findFirst({ where: { postId, usuarioId } });
      if (likeExistente) {
        await tx.like.delete({ where: { id: likeExistente.id } });
        return { liked: false, mensaje: "Like eliminado" };
      } else {
        await tx.like.create({ data: { postId, usuarioId } });
        return { liked: true, mensaje: "Like agregado" };
      }
    });
    res.json(resultado);
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(409).json({ mensaje: "Acción duplicada detectada. Intenta nuevamente." });
    }
    console.error("Error al dar like:", error);
    res.status(500).json({ mensaje: "Error al procesar like" });
  }
});

// ============================================================
// POST /comentarios/:comentarioId/respuesta — Respuesta privada
// ============================================================
router.post("/comentarios/:comentarioId/respuesta", verificarToken, verificarNoBloqueado, async (req, res) => {
  if (!["PSICOLOGO", "ADMIN"].includes(req.usuario.rol)) {
    return res.status(403).json({ mensaje: "Solo psicólogos o admins pueden enviar respuestas privadas" });
  }

  const { comentarioId } = req.params;
  const { contenido }    = req.body;

  if (!contenido?.trim()) return res.status(400).json({ mensaje: "El contenido no puede estar vacío" });

  try {
    const comentario = await prisma.comentario.findUnique({ where: { id: parseInt(comentarioId) } });
    if (!comentario) return res.status(404).json({ mensaje: "Comentario no encontrado" });

    const respuesta = await prisma.respuestaPrivada.create({
      data: {
        contenido:    contenido.trim(),
        comentarioId: parseInt(comentarioId),
        autorId:      req.usuario.id,
      },
      include: {
        autor: { select: { id: true, nombre: true, apellido: true, avatar: true, rol: true } },
      },
    });

    res.status(201).json(respuesta);
  } catch (error) {
    console.error("Error al crear respuesta privada:", error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// DELETE /comentarios/:id
// ============================================================
router.delete("/comentarios/:id", verificarToken, async (req, res) => {
  const comentarioId = parseInt(req.params.id);

  try {
    const comentario = await prisma.comentario.findUnique({ where: { id: comentarioId } });
    if (!comentario) return res.status(404).json({ error: "Comentario no encontrado" });

    if (comentario.autorId !== req.usuario.id && req.usuario.rol !== "ADMIN") {
      return res.status(403).json({ error: "No tienes permiso para borrar este comentario" });
    }

    const eliminadoPorId     = req.usuario.id;
    const eliminadoPorNombre = `${req.usuario.nombre} ${req.usuario.apellido || ""}`.trim();
    const eliminadoEn        = new Date();

    // ⚠️ CRÍTICO: actualizar alertas ANTES de borrar el comentario.
    // El schema tiene onDelete: SetNull — si borramos primero, la BD
    // pone comentarioId = NULL en Alerta y el updateMany no encuentra nada.
    await prisma.alerta.updateMany({
      where: { comentarioId },
      data: {
        comentarioEliminado: true,
        eliminadoPorId,
        eliminadoPorNombre,
        eliminadoEn,
      },
    }).catch((e) => {
      console.warn("No se pudo actualizar alerta por eliminación de comentario:", e.message);
    });

    // Marcar en los reportes que el contenido fue eliminado y por quién
    await prisma.reporte.updateMany({
      where: { ambito: "COMENTARIO", idObjetivo: comentarioId },
      data: {
        contenidoEliminado:          true,
        contenidoEliminadoEn:        eliminadoEn,
        contenidoEliminadoPorNombre: eliminadoPorNombre,
      },
    }).catch((e) => {
      console.warn("No se pudo actualizar reporte por eliminación de comentario:", e.message);
    });

    // Recién ahora borramos el comentario
    await prisma.comentario.delete({ where: { id: comentarioId } });

    res.json({ mensaje: "Comentario eliminado correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al eliminar comentario" });
  }
});

// ============================================================
// DELETE /respuestas/:id
// ============================================================
router.delete("/respuestas/:id", verificarToken, async (req, res) => {
  const respuestaId = parseInt(req.params.id);

  try {
    const respuesta = await prisma.respuestaPrivada.findUnique({ where: { id: respuestaId } });
    if (!respuesta) return res.status(404).json({ error: "Respuesta no encontrada" });

    if (respuesta.autorId !== req.usuario.id && req.usuario.rol !== "ADMIN") {
      return res.status(403).json({ error: "No autorizado" });
    }

    await prisma.respuestaPrivada.delete({ where: { id: respuestaId } });
    res.json({ mensaje: "Respuesta eliminada correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al eliminar respuesta" });
  }
});

// ============================================================
// PUT /:id/fijar — Fijar/desfijar publicación (solo ADMIN)
// ============================================================
router.put("/:id/fijar", verificarToken, async (req, res) => {
  if (req.usuario.rol !== "ADMIN") {
    return res.status(403).json({ error: "Solo el admin puede fijar publicaciones" });
  }

  const postId   = Number(req.params.id);
  const posicion = Number(req.body.posicion);

  if (![0, 1, 2].includes(posicion)) {
    return res.status(400).json({ error: "Posición inválida. Debe ser 0, 1 o 2." });
  }

  try {
    if (posicion > 0) {
      await prisma.post.updateMany({
        where: { fijado: posicion, id: { not: postId } },
        data:  { fijado: 0 },
      });
    }

    const actualizado = await prisma.post.update({
      where: { id: postId },
      data:  { fijado: posicion },
    });

    res.json(actualizado);
  } catch (error) {
    console.error("Error al fijar publicación:", error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// DELETE /:id — Eliminar publicación
// ============================================================
router.delete("/:id", verificarToken, async (req, res) => {
  const { id }    = req.params;
  const usuarioId = req.usuario.id;

  try {
    const publicacion = await prisma.post.findUnique({ where: { id: Number(id) } });
    if (!publicacion) return res.status(404).json({ error: "Publicación no encontrada" });

    if (publicacion.autorId !== usuarioId && req.usuario.rol !== "ADMIN") {
      return res.status(403).json({ error: "No autorizado" });
    }

    const eliminadoPorNombrePub = `${req.usuario.nombre} ${req.usuario.apellido || ""}`.trim();
    const eliminadoEnPub        = new Date();

    // Marcar en los reportes que la publicación fue eliminada y por quién
    await prisma.reporte.updateMany({
      where: { ambito: "PUBLICACION", idObjetivo: Number(id) },
      data: {
        contenidoEliminado:          true,
        contenidoEliminadoEn:        eliminadoEnPub,
        contenidoEliminadoPorNombre: eliminadoPorNombrePub,
      },
    }).catch((e) => {
      console.warn("No se pudo actualizar reporte por eliminación de publicación:", e.message);
    });

    await prisma.post.delete({ where: { id: Number(id) } });
    res.json({ message: "Publicación eliminada correctamente" });
  } catch (error) {
    console.error("Error al eliminar publicación:", error);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

export default router;