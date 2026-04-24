// src/services/recursosService.js
import axios from "axios";

// ✅ Usamos la misma lógica de tus otros servicios para la URL
const URL = import.meta.env.VITE_API_URL || "https://metanoia-backend-zbor.onrender.com";
const BASE_URL = URL.endsWith('/') ? URL.slice(0, -1) : URL;
const API_URL = `${BASE_URL}/api/recursos`;

// Función auxiliar para obtener el token de la misma forma que tus otros servicios
const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
};

// ──────────────────────────────────────────────────
// SECCIONES
// ──────────────────────────────────────────────────

/** Carga todas las secciones (con sus filas e items) para una emoción dada */
export const obtenerSecciones = async (emocion) => {
  try {
    const res = await axios.get(API_URL, {
      ...getAuthHeaders(),
      params: { emocion: emocion ? emocion.toLowerCase() : null }
    });
    
    // Mantenemos tu lógica de ordenamiento en el frontend por seguridad
    const data = res.data || [];
    return data.map((s) => ({
      ...s,
      recursos_filas: (s.recursos_filas || []).sort((a, b) => a.orden - b.orden),
      recursos_items: (s.recursos_items || [])
        .sort((a, b) => a.orden - b.orden)
        .map((item) => ({
          ...item,
          recursos_item_imagenes: (item.recursos_item_imagenes || []).sort(
            (a, b) => a.orden - b.orden
          ),
        })),
    }));
  } catch (error) {
    console.error("Error al obtener secciones:", error);
    throw error;
  }
};

export const crearSeccion = async ({ titulo, subtitulo, icono_url, tipo, emocion, orden }) => {
  try {
    const res = await axios.post(API_URL, { 
      titulo, 
      subtitulo: subtitulo || null,
      icono_url: icono_url || null,
      tipo, 
      emocion: emocion || null,
      orden: orden ?? 0,
    }, getAuthHeaders());
    return res.data;
  } catch (error) {
    console.error("Error al crear sección:", error);
    throw error;
  }
};

export const actualizarSeccion = async (id, updates) => {
  try {
    const res = await axios.put(`${API_URL}/secciones/${id}`, updates, getAuthHeaders());
    return res.data;
  } catch (error) {
    console.error("Error al actualizar sección:", error);
    throw error;
  }
};

export const eliminarSeccion = async (id) => {
  try {
    await axios.delete(`${API_URL}/secciones/${id}`, getAuthHeaders());
  } catch (error) {
    console.error("Error al eliminar sección:", error);
    throw error;
  }
};

// ──────────────────────────────────────────────────
// FILAS (tipo1 y tipo3)
// ──────────────────────────────────────────────────

export const crearFila = async ({ seccion_id, subtitulo, texto, imagen_url, posicion_imagen, orden }) => {
  try {
    const res = await axios.post(`${API_URL}/filas`, { 
      seccion_id, 
      subtitulo: subtitulo || null, 
      texto, 
      imagen_url: imagen_url || null,
      posicion_imagen: posicion_imagen || 'derecha',
      orden 
    }, getAuthHeaders());
    return res.data;
  } catch (error) {
    console.error("Error al crear fila:", error);
    throw error;
  }
};

export const actualizarFila = async (id, updates) => {
  try {
    const res = await axios.put(`${API_URL}/filas/${id}`, updates, getAuthHeaders());
    return res.data;
  } catch (error) {
    console.error("Error al actualizar fila:", error);
    throw error;
  }
};

export const eliminarFila = async (id) => {
  try {
    await axios.delete(`${API_URL}/filas/${id}`, getAuthHeaders());
  } catch (error) {
    console.error("Error al eliminar fila:", error);
    throw error;
  }
};

// ──────────────────────────────────────────────────
// ITEMS (tipo2)
// ──────────────────────────────────────────────────

export const crearItem = async ({ seccion_id, titulo, texto, orden }) => {
  try {
    const res = await axios.post(`${API_URL}/items`, { seccion_id, titulo, texto, orden }, getAuthHeaders());
    return res.data;
  } catch (error) {
    console.error("Error al crear item:", error);
    throw error;
  }
};

export const actualizarItem = async (id, updates) => {
  try {
    const res = await axios.put(`${API_URL}/items/${id}`, updates, getAuthHeaders());
    return res.data;
  } catch (error) {
    console.error("Error al actualizar item:", error);
    throw error;
  }
};

export const eliminarItem = async (id) => {
  try {
    await axios.delete(`${API_URL}/items/${id}`, getAuthHeaders());
  } catch (error) {
    console.error("Error al eliminar item:", error);
    throw error;
  }
};

// ──────────────────────────────────────────────────
// IMÁGENES DE ITEMS (tipo2)
// ──────────────────────────────────────────────────

export const crearImagenItem = async ({ item_id, imagen_url, orden }) => {
  try {
    const res = await axios.post(`${API_URL}/items/imagenes`, { item_id, imagen_url, orden }, getAuthHeaders());
    return res.data;
  } catch (error) {
    console.error("Error al crear imagen de item:", error);
    throw error;
  }
};

export const eliminarImagenItem = async (id) => {
  try {
    await axios.delete(`${API_URL}/items/imagenes/${id}`, getAuthHeaders());
  } catch (error) {
    console.error("Error al eliminar imagen de item:", error);
    throw error;
  }
};

// ──────────────────────────────────────────────────
// STORAGE — Subida y eliminación de imágenes
// ──────────────────────────────────────────────────

/** Sube una imagen pasando por tu backend para mantener la lógica de archivos */
export const subirImagen = async (file, carpeta = 'general') => {
  try {
    const token = localStorage.getItem("token");
    const formData = new FormData();
    formData.append("file", file);
    formData.append("carpeta", carpeta);

    const res = await axios.post(`${API_URL}/upload`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
        Authorization: `Bearer ${token}`,
      },
    });
    return res.data.publicUrl; // Tu backend debe devolver la URL de Supabase tras subirla
  } catch (error) {
    console.error("Error al subir imagen:", error);
    throw error;
  }
};

/** Elimina una imagen solicitando al backend que limpie el storage */
export const eliminarImagenStorage = async (url) => {
  try {
    await axios.post(`${API_URL}/delete-file`, { url }, getAuthHeaders());
  } catch (e) {
    console.warn('No se pudo eliminar imagen del storage:', e);
  }
};