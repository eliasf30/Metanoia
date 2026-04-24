import { Router } from "express";
import prisma from "../datos/prisma.js";
import bcrypt from "bcrypt";
import multer from "multer";
import jwt from "jsonwebtoken";
import {
  enviarCorreoVerificacion,
  enviarCorreoRecuperacion,
} from "../utils/correo.js";
import crypto from "crypto";
import path from "path";
import { createClient } from "@supabase/supabase-js";
import { verificarToken } from "../middlewares/verificarToken.js";

const router = Router();

// ── Supabase client (mismo bucket que recursos y noticias) ──
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);
const BUCKET = process.env.SUPABASE_BUCKET_RECURSOS || "recursos";

// Multer en memoria — el archivo NO se guarda en disco
const upload = multer({ storage: multer.memoryStorage() });

// Helper: sube avatar a Supabase y devuelve la URL pública
async function subirAvatarSupabase(file) {
  const ext = path.extname(file.originalname);
  const fileName = `avatares/${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(fileName, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (error) throw error;

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(fileName);
  return data.publicUrl;
}

// ==================== PING — despertador de Render ====================
// El frontend llama a esta ruta ANTES del registro para despertar el servidor.
// Es intencional que sea liviana: sin DB, sin lógica, respuesta inmediata.
router.get("/ping", (req, res) => {
  res.json({ ok: true });
});

// ==================== REGISTRO ====================
router.post("/", upload.single("avatar"), async (req, res) => {
  try {
    const {
      nombre, apellido, fechaNacimiento, genero, nickname, email,
      password, dni, telefono, matricula, rol, descripcion,
      anonimo, especialidad, ubicacion,
    } = req.body;

    console.log("Intentando registrar usuario:", email);

    let avatarUrl = null;
    if (req.file) {
      avatarUrl = await subirAvatarSupabase(req.file);
    }
    let fechaNacString = null;

    if (rol === "PSICOLOGO") {
      if (!dni || !telefono || !matricula || !fechaNacimiento || !genero || !especialidad || !ubicacion) {
        return res.status(400).json({ error: "Faltan datos obligatorios para el psicologo" });
      }
      const fechaNacObjeto = new Date(fechaNacimiento + "T00:00:00.000Z");
      if (isNaN(fechaNacObjeto.getTime())) return res.status(400).json({ error: "Fecha inválida." });
      
      const fechaLimite = new Date();
      fechaLimite.setFullYear(fechaLimite.getFullYear() - 18);
      if (fechaNacObjeto > fechaLimite) return res.status(400).json({ error: "Debes ser mayor de 18 años." });
      
      fechaNacString = fechaNacObjeto.toISOString();
    } else if (rol === "USUARIO") {
      // nickname ya no es requerido
    }

    if (!nombre || !apellido || !password || !email || !rol) {
      return res.status(400).json({ error: "Faltan campos obligatorios" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // 1. CREAR EL USUARIO EN LA DB
    const nuevoUsuario = await prisma.usuario.create({
      data: {
        nombre, apellido,
        nickname: rol === "USUARIO" ? nickname : null,
        descripcion, email,
        password: hashedPassword,
        rol,
        dni: rol === "PSICOLOGO" ? dni : null,
        telefono: rol === "PSICOLOGO" ? telefono : null,
        matricula: rol === "PSICOLOGO" ? matricula : null,
        fechaNacimiento: fechaNacString,
        genero: rol === "PSICOLOGO" ? genero : null,
        especialidad: rol === "PSICOLOGO" ? especialidad : null,
        ubicacion: rol === "PSICOLOGO" ? ubicacion : null,
        avatar: avatarUrl,
        emailVerificado: false,
        usuarioAnonimo: anonimo === "true",
      },
    });

    // 2. GENERAR TOKEN
    const token = crypto.randomBytes(32).toString("hex");
    await prisma.verificacionEmail.create({
      data: { token, usuarioId: nuevoUsuario.id },
    });

    // 3. RESPONDER AL FRONTEND DE INMEDIATO (antes del envío del correo)
    res.status(201).json({
      message: "Usuario creado con éxito. Revisa tu correo para verificar la cuenta.",
      usuario: nuevoUsuario,
    });

    // 4. ENVIAR CORREO EN SEGUNDO PLANO con reintentos
    // setImmediate garantiza que no bloquea la respuesta ya enviada.
    setImmediate(async () => {
      console.log("🔍 Enviando correo de verificación a:", nuevoUsuario.email);
      const enviado = await enviarCorreoVerificacion(nuevoUsuario.email, token);
      if (enviado) {
        console.log("✅ Correo enviado exitosamente a:", nuevoUsuario.email);
      } else {
        console.error("❌ No se pudo enviar el correo tras todos los reintentos:", nuevoUsuario.email);
      }
    });

  } catch (error) {
    console.error("Error en registro:", error);
    if (error.code === "P2002") {
      const campo = error.meta.target[0];
      return res.status(400).json({ error: `${campo} ya registrado` });
    }
    res.status(500).json({ error: "Error interno al crear el usuario" });
  }
});


router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const usuario = await prisma.usuario.findUnique({
      where: { email },
    });

    if (!usuario) {
      return res.status(404).json({ error: "usuario no encontrado" });
    }

    if (usuario.baneado) {
      return res
        .status(403)
        .json({
          error: "Tu cuenta está bloqueada. Para más información escribinos a metanoia.verificacion@gmail.com",
        });
    }

    const validPassword = await bcrypt.compare(password, usuario.password);

    if (!validPassword) {
      return res.status(401).json({ error: "Credenciales inválidas" });
    }

    const token = jwt.sign(
      {
        id: usuario.id,
        email: usuario.email,
        rol: usuario.rol,
        emailVerificado: usuario.emailVerificado,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" },
    );

    const responseUser = {
      id: usuario.id,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      nickname: usuario.nickname ?? null,
      email: usuario.email,
      rol: usuario.rol,
      avatar: usuario.avatar ?? null,
      descripcion: usuario.descripcion ?? null,
      usuarioAnonimo: usuario.usuarioAnonimo,
      emailVerificado: usuario.emailVerificado,
      createdAt: usuario.createdAt,
    };

    // Si es psicólogo, agrego los campos extra
    if (usuario.rol === "PSICOLOGO") {
      responseUser.fechaNacimiento = usuario.fechaNacimiento ?? null;
      responseUser.genero = usuario.genero ?? null;
      responseUser.dni = usuario.dni ?? null;
      responseUser.telefono = usuario.telefono ?? null;
      responseUser.matricula = usuario.matricula ?? null;
    }

    // Respuesta final
    res.json({
      message: "Login exitoso",
      token,
      usuario: responseUser,
    });
  } catch (error) {
    console.error("Error en login:", error);
    res
      .status(500)
      .json({ success: false, error: "Error interno del servidor" });
  }
});

// ==================== Verificar correo ====================
router.get("/verificar-correo/:token", async (req, res) => {
  const { token } = req.params;
  if (!token)
    return res.status(400).json({ message: "Token no proporcionado" });

  try {
    const registro = await prisma.verificacionEmail.findUnique({
      where: { token },
      include: { usuario: true },
    });

    if (!registro) {
      return res.status(400).json({ message: "Token inválido o expirado" });
    }

    if (registro.usuario.emailVerificado) {
      return res.json({ message: "Correo ya verificado" });
    }

    const usuarioActualizado = await prisma.usuario.update({
      where: { id: registro.usuarioId },
      data: { emailVerificado: true },
    });

    await prisma.verificacionEmail.delete({ where: { id: registro.id } });

    res.json({
      message: "Correo verificado con éxito",
      usuario: usuarioActualizado,
    });
  } catch (error) {
    console.error("Error verificando correo:", error);
    res.status(500).json({ message: "Error interno del servidor" });
  }
});

// ==================== Reenviar correo de verificación ====================
router.post("/reenviar-verificacion", async (req, res) => {
  const { email } = req.body;

  try {
    const usuario = await prisma.usuario.findUnique({ where: { email } });
    if (!usuario)
      return res.status(404).json({ message: "Usuario no encontrado" });
    if (usuario.emailVerificado)
      return res.status(400).json({ message: "Usuario ya verificado" });

    // Borrar tokens antiguos
    await prisma.verificacionEmail.deleteMany({
      where: { usuarioId: usuario.id },
    });

    // Crear nuevo token
    const token = crypto.randomBytes(32).toString("hex");
    await prisma.verificacionEmail.create({
      data: { token, usuarioId: usuario.id },
    });

    // Enviar correo
    await enviarCorreoVerificacion(usuario.email, token);

    res.json({ message: "Correo de verificación reenviado" });
  } catch (error) {
    console.error("Error reenviando correo:", error);
    res.status(500).json({ message: "Error interno del servidor" });
  }
});

// ==================== Obtener todos los usuarios ====================
router.get("/", async (req, res) => {
  try {
    const usuarios = await prisma.usuario.findMany();
    res.json(usuarios);
  } catch (error) {
    console.error("Error al obtener usuarios:", error);
    res.status(500).json({ error: "Error al obtener usuarios" });
  }
});

// ==================== Obtener psicólogos ====================
router.get("/psicologos", verificarToken, async (req, res) => {
  try {
    const psicologos = await prisma.usuario.findMany({
      where: { rol: "PSICOLOGO" },
      select: {
        id: true,
        nombre: true,
        apellido: true,
        descripcion: true,
        avatar: true,
        especialidad: true,
        ubicacion: true,
        createdAt: true,
      },
    });
    res.json(psicologos);
  } catch (error) {
    console.error("Error al obtener psicólogos:", error);
    res.status(500).json({ error: "Error al obtener psicólogos" });
  }
});

// ==================== Obtener usuario por ID ====================
router.get("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const usuario = await prisma.usuario.findUnique({
      where: { id: parseInt(id) },
    });

    if (!usuario) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    const usuarioSeguro = {
      id: usuario.id,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      nickname: usuario.nickname,
      avatar: usuario.avatar,
      descripcion: usuario.descripcion,
      genero: usuario.genero,
      dni: usuario.dni,
      telefono: usuario.telefono,
      matricula: usuario.matricula,
      rol: usuario.rol,
      especialidad: usuario.especialidad,
      ubicacion: usuario.ubicacion,
      fechaNacimiento: usuario.fechaNacimiento,
      usuarioAnonimo: usuario.usuarioAnonimo,
      createdAt: usuario.createdAt,
      email: usuario.emailVerificado ? usuario.email : "******",
      emailVerificado: usuario.emailVerificado,
      baneado: usuario.baneado ?? false,
    };

    res.json(usuarioSeguro);
  } catch (error) {
    console.error("Error al consultar el usuario:", error);
    res.status(500).json({ error: "Error al consultar el usuario" });
  }
});

// ✳️ ACTUALIZAR USUARIO
router.put(
  "/:id",
  verificarToken,
  upload.single("avatar"),
  async (req, res) => {
    const { id } = req.params;
    const usuarioIdToken = req.usuario?.id;

    if (Number(id) !== usuarioIdToken)
      return res.status(403).json({ error: "No puedes editar otro perfil" });

    try {
      const data = { ...req.body };
      if (req.file) {
        data.avatar = await subirAvatarSupabase(req.file);
      }

      const usuarioActualizado = await prisma.usuario.update({
        where: { id: Number(id) },
        data,
      });

      res.json(usuarioActualizado);
    } catch (error) {
      console.error("Error al actualizar perfil:", error);
      res.status(500).json({ error: "Error al actualizar el perfil" });
    }
  },
);

// ==================== Actualizar / Obtener modo anónimo ====================

// 🔹 Obtener el estado anónimo del usuario
router.get("/anonimo/:id", verificarToken, async (req, res) => {
  const { id } = req.params;

  try {
    const usuario = await prisma.usuario.findUnique({
      where: { id: parseInt(id) },
      select: { usuarioAnonimo: true },
    });

    if (!usuario) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    res.json(usuario);
  } catch (error) {
    console.error("Error al obtener estado anónimo:", error);
    res.status(500).json({ error: "Error al obtener estado anónimo" });
  }
});

// 🔹 Actualizar el estado anónimo
router.put("/anonimo/:id", verificarToken, async (req, res) => {
  const { id } = req.params;
  const { usuarioAnonimo } = req.body;

  try {
    const usuarioActualizado = await prisma.usuario.update({
      where: { id: parseInt(id) },
      data: { usuarioAnonimo },
      select: { id: true, usuarioAnonimo: true },
    });

    res.json({
      message: "Modo anónimo actualizado correctamente",
      usuario: usuarioActualizado,
    });
  } catch (error) {
    console.error("Error al actualizar modo anónimo:", error);
    res.status(500).json({ error: "Error al actualizar configuración" });
  }
});

// ── DELETE /:id — eliminar usuario y todo su contenido ──────────────────────
router.delete("/:id", verificarToken, async (req, res) => {
  const { id } = req.params;
  const adminRol = req.usuario?.rol;

  try {
    if (adminRol !== "ADMIN") {
      return res.status(403).json({ error: "No tenés permisos para realizar esta acción" });
    }
    const usuarioObj = await prisma.usuario.findUnique({ where: { id: parseInt(id) } });
    if (!usuarioObj) return res.status(404).json({ error: "Usuario no encontrado" });
    if (usuarioObj.rol === "ADMIN") return res.status(400).json({ error: "No podés eliminar a otro administrador" });

    // 1. Respuestas privadas escritas por el usuario
    await prisma.respuestaPrivada.deleteMany({ where: { autorId: parseInt(id) } });
    // 2. Respuestas privadas en sus comentarios
    const comentariosIds = (await prisma.comentario.findMany({ where: { autorId: parseInt(id) }, select: { id: true } })).map(c => c.id);
    if (comentariosIds.length > 0) {
      await prisma.respuestaPrivada.deleteMany({ where: { comentarioId: { in: comentariosIds } } });
    }
    // 3. Sus comentarios
    await prisma.comentario.deleteMany({ where: { autorId: parseInt(id) } });
    // 4. Comentarios y likes en sus publicaciones
    const pubIds = (await prisma.publicacion.findMany({ where: { autorId: parseInt(id) }, select: { id: true } })).map(p => p.id);
    if (pubIds.length > 0) {
      await prisma.respuestaPrivada.deleteMany({ where: { comentario: { publicacionId: { in: pubIds } } } });
      await prisma.comentario.deleteMany({ where: { publicacionId: { in: pubIds } } });
      await prisma.like.deleteMany({ where: { publicacionId: { in: pubIds } } });
    }
    // 5. Sus publicaciones
    await prisma.publicacion.deleteMany({ where: { autorId: parseInt(id) } });
    // 6. Sus likes en publicaciones ajenas
    await prisma.like.deleteMany({ where: { usuarioId: parseInt(id) } });
    // 7. Reportes vinculados
    await prisma.reporte.deleteMany({ where: { idReportante: parseInt(id) } });
    // 8. Tokens
    await prisma.verificacionEmail.deleteMany({ where: { usuarioId: parseInt(id) } });
    await prisma.recuperacionPassword.deleteMany({ where: { usuarioId: parseInt(id) } });
    // 9. El usuario
    await prisma.usuario.delete({ where: { id: parseInt(id) } });

    res.json({ message: "Usuario y todo su contenido eliminados correctamente." });
  } catch (error) {
    console.error("Error al eliminar usuario:", error);
    res.status(500).json({ error: "Error al eliminar el usuario", detalle: error.message });
  }
});

// ── PUT /:id/bloquear — TOGGLE bloquear / desbloquear usuario ──────────────────
router.put("/:id/bloquear", verificarToken, async (req, res) => {
  const { id } = req.params;
  const adminRol = req.usuario?.rol;

  try {
    if (adminRol !== "ADMIN") {
      return res.status(403).json({ error: "No tenés permisos para realizar esta acción" });
    }

    const usuario = await prisma.usuario.findUnique({
      where: { id: parseInt(id) },
    });

    if (!usuario) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    if (usuario.rol === "ADMIN") {
      return res.status(400).json({ error: "No podés bloquear a otro administrador" });
    }

    const nuevoEstado = !usuario.baneado;

    const usuarioActualizado = await prisma.usuario.update({
      where: { id: parseInt(id) },
      data: { baneado: nuevoEstado },
    });

    res.json({
      message: nuevoEstado
        ? "Usuario bloqueado correctamente"
        : "Usuario desbloqueado correctamente",
      usuario: usuarioActualizado,
      bloqueado: nuevoEstado,
    });
  } catch (error) {
    console.error("Error al bloquear/desbloquear usuario:", error);
    res.status(500).json({ error: "Error al cambiar el estado del usuario" });
  }
});

// ── Ruta legacy /banear redirige a /bloquear (por compatibilidad) ─────────────
router.put("/:id/banear", verificarToken, async (req, res) => {
  req.url = req.url.replace("/banear", "/bloquear");
  router.handle(req, res);
});

// ==================================================================================
// 🔑 FUNCIONALIDAD DE RECUPERACIÓN DE CONTRASEÑA
// ==================================================================================

router.post("/forgot-password", async (req, res) => {
  const { email } = req.body;

  try {
    const usuario = await prisma.usuario.findUnique({
      where: { email },
    });

    if (!usuario) {
      return res.json({
        message:
          "Si el email está registrado, recibirás un enlace para restablecer tu contraseña.",
      });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const expirationDate = new Date(Date.now() + 3600000);

    await prisma.recuperacionPassword.deleteMany({
      where: { usuarioId: usuario.id },
    });
    await prisma.recuperacionPassword.create({
      data: { token, usuarioId: usuario.id, expiraA: expirationDate },
    });

    const resetURL = `${process.env.FRONTEND_URL}/reset-password/${token}`;
    await enviarCorreoRecuperacion(usuario.email, resetURL);

    res.json({
      message:
        "Si el email está registrado, recibirás un enlace para restablecer tu contraseña.",
    });
  } catch (error) {
    console.error("Error en forgot-password:", error);
    res
      .status(500)
      .json({ message: "Error interno del servidor al solicitar reseteo." });
  }
});

router.post("/reset-password", async (req, res) => {
  const { token, newPassword } = req.body;

  if (!token || !newPassword) {
    return res
      .status(400)
      .json({ message: "Faltan datos obligatorios (token y/o contraseña)." });
  }

  if (newPassword.length < 6) {
    return res
      .status(400)
      .json({
        message: "La nueva contraseña debe tener al menos 6 caracteres.",
      });
  }

  try {
    const resetRecord = await prisma.recuperacionPassword.findUnique({
      where: { token },
    });

    if (!resetRecord || resetRecord.expiraA < new Date()) {
      if (resetRecord) {
        await prisma.recuperacionPassword.delete({
          where: { id: resetRecord.id },
        });
      }
      return res
        .status(400)
        .json({
          message: "Token inválido o expirado. Solicita un nuevo reseteo.",
        });
    }
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.usuario.update({
      where: { id: resetRecord.usuarioId },
      data: { password: hashedPassword },
    });

    await prisma.recuperacionPassword.delete({ where: { id: resetRecord.id } });

    res.json({ message: "Contraseña restablecida con éxito." });
  } catch (error) {
    console.error("Error en reset-password:", error);
    res
      .status(500)
      .json({
        message: "Error interno del servidor al restablecer contraseña.",
      });
  }
});

export default router;