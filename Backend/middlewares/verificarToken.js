import jwt from "jsonwebtoken";
import prisma from "../datos/prisma.js"; 

/**
 * Middleware para proteger rutas y extraer información del usuario.
 * Se agrega `baneado` al select para que verificarNoBloqueado
 * pueda leer req.usuario.baneado sin hacer una segunda consulta a la DB.
 */
export const verificarToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ mensaje: "No se proporcionó token de acceso" });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const usuario = await prisma.usuario.findUnique({
      where: { id: decoded.id },
      select: { 
        id: true, 
        nombre: true, 
        apellido: true, 
        rol: true,
        email: true,
        baneado: true, // 🔒 Necesario para verificarNoBloqueado
      },
    });

    if (!usuario) {
      return res.status(401).json({ mensaje: "Sesión no válida o usuario inexistente" });
    }

    req.usuario = usuario;

    next(); 
  } catch (error) {
    let mensaje = "Token inválido";
    if (error.name === "TokenExpiredError") {
      mensaje = "Tu sesión ha expirado, por favor inicia sesión nuevamente";
    }

    console.error(`❌ Fallo de autenticación: ${mensaje}`);
    
    return res.status(401).json({ 
      mensaje,
      error: error.message 
    });
  }
};