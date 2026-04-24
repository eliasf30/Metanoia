import { Router } from "express";
import prisma from "../datos/prisma.js";
import { verificarToken } from "../middlewares/verificarToken.js";

const router = Router();

function soloAdmin(req, res, next) {
  if (req.usuario?.rol !== "ADMIN")
    return res.status(403).json({ error: "Solo administradores" });
  next();
}

function soloAdminOPsicologo(req, res, next) {
  const rol = req.usuario?.rol;
  if (rol !== "ADMIN" && rol !== "PSICOLOGO")
    return res.status(403).json({ error: "Solo administradores o psicólogos" });
  next();
}

function nombreCompleto(u) {
  return `${u.nombre} ${u.apellido || ""}`.trim();
}

// ── POST / — crear reporte (sin límite por usuario) ───────────────────────────
router.post("/", verificarToken, async (req, res) => {
  try {
    const { ambito, idObjetivo, razon } = req.body;
    const idReportante = req.usuario.id;

    if (!ambito || !idObjetivo || !razon)
      return res.status(400).json({ error: "Faltan datos obligatorios" });

    // ── Validación anti-autoreporte ──────────────────────────────────────────
    try {
      if (ambito === "PERFIL") {
        // Reportar tu propio perfil
        if (Number(idObjetivo) === idReportante) {
          return res.status(403).json({ error: "No podés reportarte a vos mismo" });
        }
      } else if (ambito === "PUBLICACION") {
        const pub = await prisma.publicacion.findUnique({
          where: { id: Number(idObjetivo) },
          select: { autorId: true },
        });
        if (pub?.autorId === idReportante) {
          return res.status(403).json({ error: "No podés reportar tu propia publicación" });
        }
      } else if (ambito === "COMENTARIO") {
        const com = await prisma.comentario.findUnique({
          where: { id: Number(idObjetivo) },
          select: { autorId: true },
        });
        if (com?.autorId === idReportante) {
          return res.status(403).json({ error: "No podés reportar tu propio comentario" });
        }
      }
    } catch (checkErr) {
      console.warn("No se pudo verificar autoría (continuando):", checkErr.message);
    }
    // ────────────────────────────────────────────────────────────────────────

    // Siempre crea un nuevo reporte independiente
    const nuevo = await prisma.reporte.create({
      data: { ambito, idObjetivo, idReportante, razon, cantidad: 1 },
    });

    res.status(201).json({ mensaje: "Reporte creado", reporte: nuevo });
  } catch (error) {
    console.error("Error al crear reporte:", error);
    res.status(500).json({ error: "Error al crear el reporte" });
  }
});

// ── GET / — listar reportes con datos del reportante ─────────────────────────
router.get("/", verificarToken, soloAdminOPsicologo, async (req, res) => {
  try {
    const reportes = await prisma.reporte.findMany({
      orderBy: { creadoEn: "desc" },
    });

    const enriquecidos = await Promise.all(
      reportes.map(async (r) => {
        let reportanteNombre      = null;
        let reportanteRol         = null;
        let autorContenidoId      = null;
        let contenidoEliminado           = r.contenidoEliminado          ?? false;
        let contenidoEliminadoEn         = r.contenidoEliminadoEn        ?? null;
        let contenidoEliminadoPorNombre  = r.contenidoEliminadoPorNombre ?? null;

        try {
          const u = await prisma.usuario.findUnique({
            where: { id: r.idReportante },
            select: { nombre: true, apellido: true, rol: true },
          });
          reportanteNombre = u ? `${u.nombre} ${u.apellido || ""}`.trim() : null;
          reportanteRol    = u?.rol ?? null;
        } catch { /* silencio */ }

        // Obtener el autorId del contenido reportado y detectar si fue eliminado
        try {
          if (r.ambito === "PUBLICACION") {
            const pub = await prisma.publicacion.findUnique({ where: { id: r.idObjetivo }, select: { autorId: true } });
            autorContenidoId = pub?.autorId ?? null;
            if (!pub && !contenidoEliminado) {
              // Primera detección: marcar en DB de forma asíncrona (non-blocking)
              contenidoEliminado   = true;
              contenidoEliminadoEn = new Date();
              prisma.reporte.update({
                where: { id: r.id },
                data: { contenidoEliminado: true, contenidoEliminadoEn: contenidoEliminadoEn },
              }).catch(() => {});
            } else if (!pub) {
              contenidoEliminado = true;
            }
          } else if (r.ambito === "COMENTARIO") {
            const com = await prisma.comentario.findUnique({ where: { id: r.idObjetivo }, select: { autorId: true } });
            autorContenidoId = com?.autorId ?? null;
            if (!com) {
              // Comentario eliminado — marcar en DB si es primera vez
              if (!contenidoEliminado) {
                contenidoEliminado   = true;
                contenidoEliminadoEn = new Date();
                prisma.reporte.update({
                  where: { id: r.id },
                  data: { contenidoEliminado: true, contenidoEliminadoEn: contenidoEliminadoEn },
                }).catch(() => {});
              } else {
                contenidoEliminado = true;
              }
              // Si no tenemos el nombre de quien eliminó, buscarlo en la tabla Alerta
              if (!contenidoEliminadoPorNombre) {
                try {
                  const alertaRef = await prisma.alerta.findFirst({
                    where: { comentarioId: r.idObjetivo },
                    select: { eliminadoPorNombre: true, eliminadoEn: true },
                    orderBy: { creadaEn: "desc" },
                  });
                  if (alertaRef?.eliminadoPorNombre) {
                    contenidoEliminadoPorNombre = alertaRef.eliminadoPorNombre;
                    // Si tampoco teníamos fecha, usamos la de la alerta
                    if (!contenidoEliminadoEn && alertaRef.eliminadoEn) {
                      contenidoEliminadoEn = alertaRef.eliminadoEn;
                    }
                    // Persistir en DB para no volver a buscar
                    prisma.reporte.update({
                      where: { id: r.id },
                      data: {
                        contenidoEliminadoPorNombre,
                        contenidoEliminadoEn: contenidoEliminadoEn || new Date(),
                      },
                    }).catch(() => {});
                  }
                } catch { /* silencio */ }
              }
            }
          } else if (r.ambito === "PERFIL") {
            autorContenidoId = r.idObjetivo; // el perfil ES el usuario
          }
        } catch { /* silencio */ }

        return { ...r, reportanteNombre, reportanteRol, autorContenidoId, contenidoEliminado, contenidoEliminadoEn, contenidoEliminadoPorNombre };
      })
    );

    res.json(enriquecidos);
  } catch (error) {
    console.error("Error al obtener reportes:", error);
    res.status(500).json({ error: "Error al obtener los reportes" });
  }
});

// ── PUT /:ambito/:idObjetivo/atender — marcar como finalizado ─────────────────
router.put("/:ambito/:idObjetivo/atender", verificarToken, soloAdmin, async (req, res) => {
  const { ambito, idObjetivo } = req.params;
  const { nota, accionTomada } = req.body;

  try {
    const result = await prisma.reporte.updateMany({
      where: { ambito, idObjetivo: Number(idObjetivo), estado: "PENDIENTE" },
      data: {
        estado:            "ATENDIDO",
        estadoGestion:     accionTomada || "FINALIZADO",
        nota:              nota || null,
        accionTomada:      accionTomada || "FINALIZADO",
        atendidaEn:        new Date(),
        atendidoPor:       req.usuario.id,
        atendidoPorNombre: nombreCompleto(req.usuario),
      },
    });

    if (result.count === 0)
      return res.status(404).json({ error: "No se encontraron reportes pendientes." });

    res.json({ message: "Reporte marcado como atendido correctamente." });
  } catch (error) {
    console.error("Error al atender reporte:", error);
    res.status(500).json({ error: "Error interno del servidor." });
  }
});

// ── PATCH /:id — actualizar estado, notas, análisis ──────────────────────────
router.patch("/:id", verificarToken, soloAdminOPsicologo, async (req, res) => {
  const id = Number(req.params.id);
  const {
    estadoGestion,
    nota,
    analizandoPor,
    analizandoPorNombre,
    analizandoDesde,
    abandonar,
  } = req.body;

  try {
    const data = {};

    // ── Solo actualizar nota (sin cambiar estado) ────────────────────────────
    if (nota !== undefined) data.nota = nota;

    // ── Tomar caso para análisis ─────────────────────────────────────────────
    if (estadoGestion === "EN_ANALISIS") {
      data.estadoGestion       = "EN_ANALISIS";
      data.analizandoPor       = analizandoPor       || req.usuario.id;
      data.analizandoPorNombre = analizandoPorNombre  || nombreCompleto(req.usuario);
      data.analizandoDesde     = analizandoDesde ? new Date(analizandoDesde) : new Date();
    }

    // ── Abandonar análisis → limpiar analista, volver a pendiente ────────────
    if (abandonar === true) {
      data.estadoGestion       = null;
      data.analizandoPor       = null;
      data.analizandoPorNombre = null;
      data.analizandoDesde     = null;
    }

    // ── Finalizar desde análisis ──────────────────────────────────────────────
    if (estadoGestion === "FINALIZADO") {
      const reporteActual = await prisma.reporte.findUnique({
        where: { id },
        select: { analizandoPor: true },
      });
      if (reporteActual?.analizandoPor && reporteActual.analizandoPor !== req.usuario.id) {
        return res.status(403).json({
          error: "Solo el analista asignado puede finalizar este caso.",
        });
      }
      data.estadoGestion     = "FINALIZADO";
      data.estado            = "ATENDIDO";
      data.accionTomada      = "FINALIZADO";
      data.atendidaEn        = new Date();
      data.atendidoPor       = req.usuario.id;
      data.atendidoPorNombre = nombreCompleto(req.usuario);
    }

    if (Object.keys(data).length === 0)
      return res.status(400).json({ error: "No hay datos para actualizar." });

    const reporte = await prisma.reporte.update({ where: { id }, data });
    res.json(reporte);
  } catch (error) {
    console.error("Error al actualizar reporte:", error);
    res.status(500).json({ error: "Error interno del servidor." });
  }
});

// ── DELETE /:id ───────────────────────────────────────────────────────────────
router.delete("/:id", verificarToken, soloAdmin, async (req, res) => {
  try {
    await prisma.reporte.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: "Reporte eliminado correctamente." });
  } catch (error) {
    console.error("Error al eliminar reporte:", error);
    res.status(500).json({ error: "Error interno del servidor." });
  }
});

export default router;