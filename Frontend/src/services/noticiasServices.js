// src/services/noticiasServices.js
import axios from "axios";

const URL = import.meta.env.VITE_API_URL || "https://metanoia-backend-zbor.onrender.com";
const BASE_URL = URL.endsWith("/") ? URL.slice(0, -1) : URL;
const API_URL = `${BASE_URL}/api/noticias`;

const getAuthHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

// ── Obtener todas las noticias ──
export const obtenerNoticias = async () => {
  const res = await axios.get(API_URL, getAuthHeaders());
  return res.data;
};

// ── Crear noticia (título, contenido, imagen_url?, url_externa?) ──
export const crearNoticia = async ({ titulo, contenido, imagen_url, url_externa }) => {
  const res = await axios.post(
    API_URL,
    { titulo, contenido, imagen_url: imagen_url || null, url_externa: url_externa || null },
    getAuthHeaders()
  );
  return res.data;
};

// ── Actualizar noticia ──
export const actualizarNoticia = async (id, { titulo, contenido, imagen_url, url_externa }) => {
  const res = await axios.put(
    `${API_URL}/${id}`,
    { titulo, contenido, imagen_url: imagen_url ?? null, url_externa: url_externa ?? null },
    getAuthHeaders()
  );
  return res.data;
};

// ── Eliminar noticia ──
export const eliminarNoticia = async (id) => {
  await axios.delete(`${API_URL}/${id}`, getAuthHeaders());
};

// ── Subir imagen al bucket de Supabase ──
export const subirImagenNoticia = async (file) => {
  const token = localStorage.getItem("token");
  const formData = new FormData();
  formData.append("file", file);

  const res = await axios.post(`${API_URL}/upload`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
      Authorization: `Bearer ${token}`,
    },
  });
  return res.data.publicUrl;
};