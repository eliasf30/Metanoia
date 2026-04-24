import axios from "axios";

const URL     = import.meta.env.VITE_API_URL || "https://metanoia-backend-zbor.onrender.com";
const API_URL = `${URL}/api/publicaciones`;

export const crearPublicacion = async (formData) => {
  const token = localStorage.getItem("token");
  const response = await axios.post(API_URL, formData, {
    headers: { "Content-Type": "multipart/form-data", Authorization: `Bearer ${token}` },
  });
  return response.data;
};

export const obtenerFeed = async () => {
  const token    = localStorage.getItem("token");
  const response = await axios.get(API_URL, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
};

export const obtenerPublicacion = async (id) => {
  const token    = localStorage.getItem("token");
  const response = await axios.get(`${API_URL}/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
};

export const crearComentario = async (postId, contenido, anonimo = false) => {
  const token    = localStorage.getItem("token");
  const response = await axios.post(
    `${API_URL}/${postId}/comentarios`,
    { contenido, anonimo },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return response.data;
};

/** Edita el contenido de un comentario. Solo el autor o admin. */
export const editarComentario = async (comentarioId, contenido) => {
  const token = localStorage.getItem("token");
  const res   = await axios.put(
    `${API_URL}/comentarios/${comentarioId}`,
    { contenido },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return res.data;
};

/**
 * Cambia la visibilidad de un comentario.
 * Solo ADMIN y PSICOLOGO. oculto = true → ocultar | false → hacer visible.
 */
export const cambiarVisibilidadComentario = async (comentarioId, oculto) => {
  const token = localStorage.getItem("token");
  const res   = await axios.put(
    `${API_URL}/comentarios/${comentarioId}/visibilidad`,
    { oculto },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return res.data;
};

export const obtenerPublicacionesPorUsuario = async (usuarioId) => {
  const token = localStorage.getItem("token");
  const res   = await axios.get(`${API_URL}/usuario/${usuarioId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};

export const editarPublicacion = async (id, formData) => {
  const token = localStorage.getItem("token");
  const res   = await axios.put(`${API_URL}/${id}`, formData, {
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const eliminarPublicacion = async (id) => {
  const token = localStorage.getItem("token");
  const res   = await axios.delete(`${API_URL}/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};

export const eliminarComentario = async (comentarioId) => {
  const token = localStorage.getItem("token");
  await axios.delete(`${API_URL}/comentarios/${comentarioId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
};

/** Fija o desfija una publicación. Solo ADMIN.
 *  posicion: 0 = desfijar | 1 = primer lugar | 2 = segundo lugar */
export const fijarPublicacion = async (id, posicion) => {
  const token = localStorage.getItem("token");
  const res   = await axios.put(
    `${API_URL}/${id}/fijar`,
    { posicion },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return res.data;
};

export const toggleLike = async (postId) => {
  const token = localStorage.getItem("token");
  const res   = await axios.post(
    `${API_URL}/${postId}/like`,
    {},
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return res.data;
};

export const obtenerLikes = async (postId) => {
  const token = localStorage.getItem("token");
  const res   = await axios.get(`${API_URL}/${postId}/likes`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};

export const obtenerPublicacionDeComentario = async (comentarioId) => {
  const token = localStorage.getItem("token");
  const res   = await axios.get(`${API_URL}/${comentarioId}/publicacion`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data.postId;
};

// ── Respuestas Privadas ───────────────────────────────────────────────────────

/** Crea una respuesta privada. Solo PSICOLOGO y ADMIN. */
export const crearRespuestaPrivada = async (comentarioId, contenido) => {
  const token = localStorage.getItem("token");
  const res   = await axios.post(
    `${API_URL}/comentarios/${comentarioId}/respuesta`,
    { contenido },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return res.data;
};

/** Elimina una respuesta privada. Solo su autor o admin. */
export const eliminarRespuestaPrivada = async (respuestaId) => {
  const token = localStorage.getItem("token");
  await axios.delete(`${API_URL}/respuestas/${respuestaId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
};