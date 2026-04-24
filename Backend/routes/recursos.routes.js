// routes/recursos_routes.js
import { Router } from "express";
import { createClient } from "@supabase/supabase-js";
import multer from "multer";
import path from "path";
import { verificarToken } from "../middlewares/verificarToken.js";

const router = Router();

// ── Supabase client ──────────────────────────────────────
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// ── Multer en memoria (no disco) ─────────────────────────
const upload = multer({ storage: multer.memoryStorage() });

// ════════════════════════════════════════════════════════
// SECCIONES
// ════════════════════════════════════════════════════════

/**
 * GET /api/recursos
 * Trae todas las secciones con sus filas e items para una emoción
 * Query: ?emocion=miedo
 */
router.get("/", verificarToken, async (req, res) => {
  try {
    const { emocion } = req.query;

    let query = supabase
      .from("recursos_secciones")
      .select(`
        *,
        recursos_filas ( * ),
        recursos_items (
          *,
          recursos_item_imagenes ( * )
        )
      `)
      .order("orden", { ascending: true });

    if (emocion) {
      query = query.eq("emocion", emocion.toLowerCase());
    }

    const { data, error } = await query;
    if (error) throw error;

    res.json(data || []);
  } catch (error) {
    console.error("Error al obtener secciones:", error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/recursos
 * Crea una nueva sección
 */
router.post("/", verificarToken, async (req, res) => {
  try {
    const { titulo, subtitulo, icono_url, tipo, emocion, orden } = req.body;

    if (!titulo || !tipo) {
      return res.status(400).json({ error: "titulo y tipo son requeridos" });
    }

    const { data, error } = await supabase
      .from("recursos_secciones")
      .insert([{
        titulo,
        subtitulo: subtitulo || null,
        icono_url: icono_url || null,
        tipo,
        emocion: emocion || null,
        orden: orden ?? 0,
        creador_id: req.usuario?.id || null,
      }])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    console.error("Error al crear sección:", error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /api/recursos/secciones/:id
 */
router.put("/secciones/:id", verificarToken, async (req, res) => {
  try {
    const { id } = req.params;
    const usuarioRol = req.usuario?.rol;
    const usuarioId  = req.usuario?.id;

    // Los psicólogos solo pueden editar secciones que ellos crearon
    if (usuarioRol === "PSICOLOGO") {
      const { data: sec, error: fetchError } = await supabase
        .from("recursos_secciones")
        .select("creador_id")
        .eq("id", id)
        .single();

      if (fetchError) throw fetchError;
      if (Number(sec.creador_id) !== Number(usuarioId)) {
        return res.status(403).json({ error: "No tenés permiso para editar esta sección." });
      }
    }

    const { data, error } = await supabase
      .from("recursos_secciones")
      .update(req.body)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (error) {
    console.error("Error al actualizar sección:", error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /api/recursos/secciones/:id
 */
router.delete("/secciones/:id", verificarToken, async (req, res) => {
  try {
    const { id } = req.params;
    const usuarioRol = req.usuario?.rol;
    const usuarioId  = req.usuario?.id;

    // Los psicólogos solo pueden eliminar secciones que ellos crearon
    if (usuarioRol === "PSICOLOGO") {
      const { data: sec, error: fetchError } = await supabase
        .from("recursos_secciones")
        .select("creador_id")
        .eq("id", id)
        .single();

      if (fetchError) throw fetchError;
      if (Number(sec.creador_id) !== Number(usuarioId)) {
        return res.status(403).json({ error: "No tenés permiso para eliminar esta sección." });
      }
    }

    const { error } = await supabase
      .from("recursos_secciones")
      .delete()
      .eq("id", id);

    if (error) throw error;
    res.json({ message: "Sección eliminada" });
  } catch (error) {
    console.error("Error al eliminar sección:", error);
    res.status(500).json({ error: error.message });
  }
});

// ════════════════════════════════════════════════════════
// FILAS (tipo1 y tipo3)
// ════════════════════════════════════════════════════════

router.post("/filas", verificarToken, async (req, res) => {
  try {
    const { seccion_id, subtitulo, texto, imagen_url, posicion_imagen, orden } = req.body;

    const { data, error } = await supabase
      .from("recursos_filas")
      .insert([{ seccion_id, subtitulo: subtitulo || null, texto, imagen_url: imagen_url || null, posicion_imagen: posicion_imagen || "derecha", orden }])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    console.error("Error al crear fila:", error);
    res.status(500).json({ error: error.message });
  }
});

router.put("/filas/:id", verificarToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from("recursos_filas")
      .update(req.body)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (error) {
    console.error("Error al actualizar fila:", error);
    res.status(500).json({ error: error.message });
  }
});

router.delete("/filas/:id", verificarToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from("recursos_filas").delete().eq("id", id);
    if (error) throw error;
    res.json({ message: "Fila eliminada" });
  } catch (error) {
    console.error("Error al eliminar fila:", error);
    res.status(500).json({ error: error.message });
  }
});

// ════════════════════════════════════════════════════════
// ITEMS (tipo2)
// ════════════════════════════════════════════════════════

// ⚠️ IMPORTANTE: esta ruta DEBE ir ANTES de /items/:id
// para que Express no confunda "imagenes" con un :id
router.post("/items/imagenes", verificarToken, async (req, res) => {
  try {
    const { item_id, imagen_url, orden } = req.body;

    const { data, error } = await supabase
      .from("recursos_item_imagenes")
      .insert([{ item_id, imagen_url, orden }])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    console.error("Error al crear imagen de item:", error);
    res.status(500).json({ error: error.message });
  }
});

router.delete("/items/imagenes/:id", verificarToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from("recursos_item_imagenes")
      .delete()
      .eq("id", id);
    if (error) throw error;
    res.json({ message: "Imagen eliminada" });
  } catch (error) {
    console.error("Error al eliminar imagen de item:", error);
    res.status(500).json({ error: error.message });
  }
});

router.post("/items", verificarToken, async (req, res) => {
  try {
    const { seccion_id, titulo, texto, orden } = req.body;

    const { data, error } = await supabase
      .from("recursos_items")
      .insert([{ seccion_id, titulo, texto, orden }])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    console.error("Error al crear item:", error);
    res.status(500).json({ error: error.message });
  }
});

router.put("/items/:id", verificarToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from("recursos_items")
      .update(req.body)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (error) {
    console.error("Error al actualizar item:", error);
    res.status(500).json({ error: error.message });
  }
});

router.delete("/items/:id", verificarToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from("recursos_items").delete().eq("id", id);
    if (error) throw error;
    res.json({ message: "Item eliminado" });
  } catch (error) {
    console.error("Error al eliminar item:", error);
    res.status(500).json({ error: error.message });
  }
});

// ════════════════════════════════════════════════════════
// STORAGE — Subida y eliminación de imágenes
// ════════════════════════════════════════════════════════

/**
 * POST /api/recursos/upload
 * Recibe el archivo y lo sube al bucket "recursos" en Supabase Storage
 */
router.post("/upload", verificarToken, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No se recibió ningún archivo" });
    }

    const carpeta = req.body.carpeta || "general";
    const ext = path.extname(req.file.originalname);
    const fileName = `${carpeta}/${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
    const BUCKET = process.env.SUPABASE_BUCKET_RECURSOS || "recursos";

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(fileName, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false,
      });

    if (uploadError) throw uploadError;

    const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(fileName);

    res.json({ publicUrl: urlData.publicUrl });
  } catch (error) {
    console.error("Error al subir imagen:", error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/recursos/delete-file
 * Elimina un archivo del bucket dado su URL pública
 */
router.post("/delete-file", verificarToken, async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: "URL requerida" });

    const BUCKET = process.env.SUPABASE_BUCKET_RECURSOS || "recursos";
    const bucketPrefix = `/object/public/${BUCKET}/`;
    const idx = url.indexOf(bucketPrefix);

    if (idx === -1) {
      return res.status(400).json({ error: "URL no corresponde al bucket configurado" });
    }

    const filePath = url.slice(idx + bucketPrefix.length);
    const { error } = await supabase.storage.from(BUCKET).remove([filePath]);
    if (error) throw error;

    res.json({ message: "Archivo eliminado del storage" });
  } catch (error) {
    console.error("Error al eliminar archivo del storage:", error);
    res.status(500).json({ error: error.message });
  }
});

export default router;