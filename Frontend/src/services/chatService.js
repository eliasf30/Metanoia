import axios from "axios";

const URL = import.meta.env.VITE_API_URL || "https://metanoia-backend-zbor.onrender.com";
const API_URL = `${URL}/api/chat`;

const getAuthHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export const getChats = async (usuarioId) => {
  const res = await axios.get(`${API_URL}/${usuarioId}`, getAuthHeaders());
  return res.data;
};

export const getMensajes = async (usuarioId, otroUsuarioId) => {
  const res = await axios.get(
    `${API_URL}/mensajes/${usuarioId}/${otroUsuarioId}`,
    getAuthHeaders()
  );
  return res.data;
};

/**
 * Trae solo los mensajes nuevos a partir de una fecha.
 * Usarlo para polling eficiente: en vez de traer todo, solo trae lo nuevo.
 *
 * Ejemplo de uso en el componente:
 *   const ultimo = mensajes.at(-1)?.createdAt;
 *   const nuevos = await getMensajesNuevos(miId, otroId, ultimo);
 *   if (nuevos.length) setMensajes(prev => [...prev, ...nuevos]);
 */
export const getMensajesNuevos = async (usuarioId, otroUsuarioId, desde) => {
  const res = await axios.get(
    `${API_URL}/mensajes/${usuarioId}/${otroUsuarioId}`,
    {
      ...getAuthHeaders(),
      params: { desde },
    }
  );
  return res.data;
};

export const enviarMensaje = async (emisorId, receptorId, contenido) => {
  const res = await axios.post(
    API_URL,
    { emisorId, receptorId, contenido },
    getAuthHeaders()
  );
  return res.data;
};