// middlewares/verificarNoBloqueado.js
// Usar SIEMPRE después de verificarToken.
// verificarToken ya obtiene el usuario de la DB (incluyendo baneado),
// así que este middleware no necesita hacer una segunda consulta.

export const verificarNoBloqueado = (req, res, next) => {
  if (req.usuario?.baneado) {
    return res.status(403).json({
      error:
        "Tu cuenta está bloqueada. Comunicate con el equipo de Metanoia para más información.",
      bloqueado: true,
    });
  }
  next();
};