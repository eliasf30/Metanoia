import express from "express";
import prisma from "../datos/prisma.js";
import { verificarToken } from "../middlewares/verificarToken.js";

const router = express.Router();

function soloAdminOPsicologo(req, res, next) {
  if (!["ADMIN", "PSICOLOGO"].includes(req.usuario?.rol)) {
    return res.status(403).json({ mensaje: "Acceso denegado" });
  }
  next();
}

function soloAdmin(req, res, next) {
  if (req.usuario?.rol !== "ADMIN") {
    return res.status(403).json({ mensaje: "Acceso denegado: solo administradores" });
  }
  next();
}

// 📋 GET / — por defecto excluye REVISADAS
router.get("/", verificarToken, soloAdminOPsicologo, async (req, res) => {
  try {
    const { estado } = req.query;

    let whereClause;
    if (!estado || estado === "") {
      whereClause = { estado: { not: "REVISADA" } };
    } else if (estado === "TODAS") {
      whereClause = {};
    } else {
      whereClause = { estado };
    }

    const alertas = await prisma.alerta.findMany({
      where: whereClause,
      orderBy: { creadaEn: "desc" },
      include: {
        usuario: { select: { rol: true } },
        // Incluir quién vio cada alerta
        vistas: { select: { usuarioId: true } },
      },
    });

    const resultado = alertas.map((a) => ({
      ...a,
      usuarioRol: a.usuario?.rol ?? null,
      vistoPor: a.vistas.map((v) => v.usuarioId), // array de IDs que la vieron
      usuario: undefined,
      vistas: undefined,
    }));

    res.json(resultado);
  } catch (error) {
    console.error("Error al obtener alertas:", error);
    res.status(500).json({ mensaje: "Error al obtener alertas" });
  }
});

// 👁️ POST /:id/visto — marcar alerta como vista por el usuario actual
router.post("/:id/visto", verificarToken, soloAdminOPsicologo, async (req, res) => {
  try {
    const alertaId = Number(req.params.id);
    const usuarioId = req.usuario.id;

    await prisma.alertaVista.upsert({
      where: { alertaId_usuarioId: { alertaId, usuarioId } },
      update: { vistoPor: new Date() },
      create: { alertaId, usuarioId },
    });

    window?.dispatchEvent?.(new CustomEvent("alerta:vista"));
    res.json({ ok: true });
  } catch (error) {
    console.error("Error al marcar alerta como vista:", error);
    res.status(500).json({ mensaje: "Error al marcar como vista" });
  }
});

// 👁️ DELETE /:id/visto — desmarcar alerta como vista
router.delete("/:id/visto", verificarToken, soloAdminOPsicologo, async (req, res) => {
  try {
    const alertaId = Number(req.params.id);
    const usuarioId = req.usuario.id;

    await prisma.alertaVista.deleteMany({
      where: { alertaId, usuarioId },
    });

    res.json({ ok: true });
  } catch (error) {
    console.error("Error al desmarcar alerta como vista:", error);
    res.status(500).json({ mensaje: "Error al desmarcar" });
  }
});

// ✅ Marcar alerta como revisada
router.patch("/:id/revisar", verificarToken, soloAdminOPsicologo, async (req, res) => {
  try {
    const { id } = req.params;

    const alerta = await prisma.alerta.update({
      where: { id: Number(id) },
      data: {
        estado: "REVISADA",
        notaRevision: req.body.nota || null,
        revisadaEn: new Date(),
        revisadaPor: req.usuario.id,
        revisadaPorNombre: `${req.usuario.nombre} ${req.usuario.apellido || ""}`.trim(),
        accionTomada: req.body.accionTomada || "REVISADA",
      },
    });

    res.json(alerta);
  } catch (error) {
    console.error("Error al actualizar alerta:", error);
    res.status(500).json({ mensaje: "Error al actualizar alerta" });
  }
});

// 🔍 Marcar como "en análisis"
router.patch("/:id/analizando", verificarToken, soloAdminOPsicologo, async (req, res) => {
  try {
    const { id } = req.params;
    const { analizandoPor, analizandoPorNombre, analizandoDesde } = req.body;

    const nombreAnalista = analizandoPorNombre || `${req.usuario.nombre} ${req.usuario.apellido || ""}`.trim();
    const fechaToma      = analizandoDesde ? new Date(analizandoDesde) : new Date();
    const analista       = analizandoPor   || req.usuario.id;

    const alertaActual = await prisma.alerta.findUnique({ where: { id: Number(id) } });
    if (!alertaActual) return res.status(404).json({ mensaje: "Alerta no encontrada" });

    if (alertaActual.analizandoPor && alertaActual.analizandoPor !== analista) {
      return res.status(409).json({ mensaje: "Este caso ya está siendo analizado por otro profesional" });
    }

    let log = [];
    try { log = JSON.parse(alertaActual.notasAnalisis || "[]"); } catch {}

    log.push({
      autorId: analista,
      autor:   nombreAnalista,
      texto:   `✅ ${nombreAnalista} tomó el caso.`,
      fecha:   fechaToma.toISOString(),
      tipo:    "TOMADO",
    });

    const alerta = await prisma.alerta.update({
      where: { id: Number(id) },
      data: {
        analizandoPor:       analista,
        analizandoPorNombre: nombreAnalista,
        analizandoDesde:     fechaToma,
        notasAnalisis:       JSON.stringify(log),
      },
    });

    res.json(alerta);
  } catch (error) {
    console.error("Error al marcar alerta como en análisis:", error);
    res.status(500).json({ mensaje: "Error al marcar alerta" });
  }
});

// 📝 Agregar / editar nota durante análisis
router.patch("/:id/nota-analisis", verificarToken, soloAdminOPsicologo, async (req, res) => {
  try {
    const { id } = req.params;
    const { nota, editar, eliminar, indice } = req.body;
    const autorNombre = `${req.usuario.nombre} ${req.usuario.apellido || ""}`.trim();

    const alerta = await prisma.alerta.findUnique({ where: { id: Number(id) } });
    if (!alerta) return res.status(404).json({ mensaje: "Alerta no encontrada" });

    let logActual = [];
    try { logActual = JSON.parse(alerta.notasAnalisis || "[]"); } catch {}

    if (eliminar && indice !== undefined) {
      if (!logActual[indice] || logActual[indice].autorId !== req.usuario.id) {
        return res.status(403).json({ mensaje: "No podés eliminar notas de otros" });
      }
      logActual.splice(indice, 1);
    } else if (editar && indice !== undefined) {
      if (!logActual[indice] || logActual[indice].autorId !== req.usuario.id) {
        return res.status(403).json({ mensaje: "No podés editar notas de otros" });
      }
      logActual[indice] = { ...logActual[indice], texto: nota, editadoEn: new Date().toISOString() };
    } else {
      logActual.push({
        autorId: req.usuario.id,
        autor:   autorNombre,
        texto:   nota,
        fecha:   new Date().toISOString(),
      });
    }

    const updated = await prisma.alerta.update({
      where: { id: Number(id) },
      data: { notasAnalisis: JSON.stringify(logActual) },
    });

    res.json(updated);
  } catch (error) {
    console.error("Error al guardar nota de análisis:", error);
    res.status(500).json({ mensaje: "Error al guardar nota" });
  }
});

// 🗑️ Eliminar alerta (solo ADMIN)
router.delete("/:id", verificarToken, soloAdmin, async (req, res) => {
  try {
    await prisma.alerta.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: "Alerta eliminada correctamente." });
  } catch (error) {
    console.error("Error al eliminar alerta:", error);
    res.status(500).json({ mensaje: "Error al eliminar alerta" });
  }
});

// 🚨 POST interno — usado por publicaciones_routes al detectar riesgo
router.post("/", async (req, res) => {
  try {
    const { usuarioId, nombre, apellido, contenido, comentarioId } = req.body;

    if (!usuarioId || !nombre || !apellido || !contenido) {
      return res.status(400).json({ mensaje: "Faltan datos requeridos" });
    }

    const alerta = await prisma.alerta.create({
      data: { usuarioId, nombre, apellido, contenido, comentarioId: comentarioId || null },
    });

    console.log("🚨 Nueva alerta creada:", alerta.id);
    res.status(201).json(alerta);
  } catch (error) {
    console.error("Error al crear alerta:", error);
    res.status(500).json({ mensaje: "Error al crear alerta" });
  }
});

// 🔓 Liberar alerta
router.patch("/:id/liberar", verificarToken, soloAdminOPsicologo, async (req, res) => {
  try {
    const { id } = req.params;
    const nombreQueLiberó = `${req.usuario.nombre} ${req.usuario.apellido || ""}`.trim();

    const alerta = await prisma.alerta.findUnique({ where: { id: Number(id) } });
    if (!alerta) return res.status(404).json({ mensaje: "Alerta no encontrada" });

    if (alerta.analizandoPor !== req.usuario.id) {
      return res.status(403).json({ mensaje: "Solo el analista asignado puede liberar este caso" });
    }

    let log = [];
    try { log = JSON.parse(alerta.notasAnalisis || "[]"); } catch {}

    log.push({
      autorId: req.usuario.id,
      autor:   nombreQueLiberó,
      texto:   `⚠️ Caso liberado por ${nombreQueLiberó}. Queda disponible para que otro profesional lo tome.`,
      fecha:   new Date().toISOString(),
      tipo:    "LIBERADO",
    });

    const updated = await prisma.alerta.update({
      where: { id: Number(id) },
      data: {
        analizandoPor:       null,
        analizandoPorNombre: null,
        analizandoDesde:     null,
        notasAnalisis:       JSON.stringify(log),
      },
    });

    res.json(updated);
  } catch (error) {
    console.error("Error al liberar alerta:", error);
    res.status(500).json({ mensaje: "Error al liberar la alerta" });
  }
});

// 🔄 Reabrir alerta revisada
router.patch("/:id/reabrir", verificarToken, soloAdminOPsicologo, async (req, res) => {
  try {
    const { id } = req.params;

    const alerta = await prisma.alerta.findUnique({ where: { id: Number(id) } });
    if (!alerta) return res.status(404).json({ mensaje: "Alerta no encontrada" });

    if (alerta.revisadaPor !== req.usuario.id) {
      return res.status(403).json({ mensaje: "Solo quien finalizó el caso puede reabrirlo" });
    }

    const updated = await prisma.alerta.update({
      where: { id: Number(id) },
      data: {
        estado:              "PENDIENTE",
        revisadaEn:          null,
        revisadaPor:         null,
        revisadaPorNombre:   null,
        notaRevision:        null,
        accionTomada:        null,
        analizandoPor:       null,
        analizandoPorNombre: null,
        analizandoDesde:     null,
      },
    });

    res.json(updated);
  } catch (error) {
    console.error("Error al reabrir alerta:", error);
    res.status(500).json({ mensaje: "Error al reabrir la alerta" });
  }
});

export default router;

export async function crearAlerta({ usuarioId, nombre, apellido, contenido, comentarioId }) {
  try {
    const alerta = await prisma.alerta.create({
      data: { usuarioId, nombre, apellido, contenido, comentarioId: comentarioId || null },
    });
    console.log("🚨 Nueva alerta creada:", alerta.id);
    return alerta;
  } catch (error) {
    console.error("Error al crear alerta:", error);
    throw error;
  }
}