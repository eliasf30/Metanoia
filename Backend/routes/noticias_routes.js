// routes/noticias_routes.js
import { Router } from "express";
import { createClient } from "@supabase/supabase-js";
import multer from "multer";
import path from "path";
import { verificarToken } from "../middlewares/verificarToken.js";

const router = Router();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const upload = multer({ storage: multer.memoryStorage() });
const BUCKET = process.env.SUPABASE_BUCKET_RECURSOS || "recursos";

// ════════════════════════════════════════════════════════
// GET /api/noticias — Obtener todas las noticias con autor
// ════════════════════════════════════════════════════════
router.get("/", verificarToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("noticias")
      .select(`
        *,
        Usuario ( id, nombre, apellido, avatar, rol )
      `)
      .order("created_at", { ascending: false });

    if (error) throw error;

    // Normalizar formato de autor para compatibilidad con el frontend
    const noticias = (data || []).map((n) => ({
      ...n,
      autor: n.Usuario || {},
      Usuario: undefined,
    }));

    res.json(noticias);
  } catch (error) {
    console.error("Error al obtener noticias:", error);
    res.status(500).json({ error: error.message });
  }
});

// ════════════════════════════════════════════════════════
// POST /api/noticias — Crear noticia (ADMIN o PSICOLOGO)
// ════════════════════════════════════════════════════════
router.post("/", verificarToken, async (req, res) => {
  try {
    const { titulo, contenido, imagen_url, url_externa } = req.body;

    if (!titulo?.trim() || !contenido?.trim()) {
      return res.status(400).json({ error: "titulo y contenido son requeridos" });
    }

    if (!["ADMIN", "PSICOLOGO"].includes(req.usuario.rol)) {
      return res.status(403).json({ error: "No tenés permiso para publicar noticias" });
    }

    const { data, error } = await supabase
      .from("noticias")
      .insert([{
        titulo: titulo.trim(),
        contenido: contenido.trim(),
        imagen_url: imagen_url || null,
        url_externa: url_externa || null,
        autor_id: req.usuario.id,
      }])
      .select(`*, Usuario ( id, nombre, apellido, avatar, rol )`)
      .single();

    if (error) throw error;

    res.status(201).json({
      ...data,
      autor: data.Usuario || {},
      Usuario: undefined,
    });
  } catch (error) {
    console.error("Error al crear noticia:", error);
    res.status(500).json({ error: error.message });
  }
});

// ════════════════════════════════════════════════════════
// PUT /api/noticias/:id — Editar noticia (ADMIN o PSICOLOGO autor)
// ════════════════════════════════════════════════════════
router.put("/:id", verificarToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { titulo, contenido, imagen_url, url_externa } = req.body;

    // Si no es ADMIN, verificar que sea el autor
    if (req.usuario.rol !== "ADMIN") {
      if (req.usuario.rol !== "PSICOLOGO") {
        return res.status(403).json({ error: "No tenés permiso para editar noticias" });
      }
      const { data: noticia, error: fetchError } = await supabase
        .from("noticias")
        .select("autor_id")
        .eq("id", id)
        .single();
      if (fetchError) throw fetchError;
      if (noticia.autor_id !== req.usuario.id) {
        return res.status(403).json({ error: "Solo podés editar tus propias noticias" });
      }
    }

    const { data, error } = await supabase
      .from("noticias")
      .update({
        titulo: titulo?.trim(),
        contenido: contenido?.trim(),
        imagen_url: imagen_url ?? null,
        url_externa: url_externa ?? null,
      })
      .eq("id", id)
      .select(`*, Usuario ( id, nombre, apellido, avatar, rol )`)
      .single();

    if (error) throw error;

    res.json({
      ...data,
      autor: data.Usuario || {},
      Usuario: undefined,
    });
  } catch (error) {
    console.error("Error al actualizar noticia:", error);
    res.status(500).json({ error: error.message });
  }
});

// ════════════════════════════════════════════════════════
// DELETE /api/noticias/:id — Eliminar noticia (ADMIN o PSICOLOGO autor)
// ════════════════════════════════════════════════════════
router.delete("/:id", verificarToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Si no es ADMIN, verificar que sea el autor
    if (req.usuario.rol !== "ADMIN") {
      if (req.usuario.rol !== "PSICOLOGO") {
        return res.status(403).json({ error: "No tenés permiso para eliminar noticias" });
      }
      const { data: noticiaCheck, error: fetchError } = await supabase
        .from("noticias")
        .select("autor_id")
        .eq("id", id)
        .single();
      if (fetchError) throw fetchError;
      if (noticiaCheck.autor_id !== req.usuario.id) {
        return res.status(403).json({ error: "Solo podés eliminar tus propias noticias" });
      }
    }

    // Si tiene imagen en storage, la eliminamos también
    const { data: noticia } = await supabase
      .from("noticias")
      .select("imagen_url")
      .eq("id", id)
      .single();

    if (noticia?.imagen_url) {
      const bucketPrefix = `/object/public/${BUCKET}/`;
      const idx = noticia.imagen_url.indexOf(bucketPrefix);
      if (idx !== -1) {
        const filePath = noticia.imagen_url.slice(idx + bucketPrefix.length);
        await supabase.storage.from(BUCKET).remove([filePath]).catch(() => {});
      }
    }

    const { error } = await supabase.from("noticias").delete().eq("id", id);
    if (error) throw error;

    res.json({ message: "Noticia eliminada" });
  } catch (error) {
    console.error("Error al eliminar noticia:", error);
    res.status(500).json({ error: error.message });
  }
});

// ════════════════════════════════════════════════════════
// POST /api/noticias/upload — Subir imagen al bucket
// ════════════════════════════════════════════════════════
router.post("/upload", verificarToken, upload.single("file"), async (req, res) => {
  try {
    if (!["ADMIN", "PSICOLOGO"].includes(req.usuario.rol)) {
      return res.status(403).json({ error: "Sin permiso" });
    }
    if (!req.file) {
      return res.status(400).json({ error: "No se recibió ningún archivo" });
    }

    const ext = path.extname(req.file.originalname);
    const fileName = `noticias/${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;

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
    console.error("Error al subir imagen de noticia:", error);
    res.status(500).json({ error: error.message });
  }
});

export default router;