import axios from "axios";

const URL = import.meta.env.VITE_API_URL || "https://metanoia-backend-zbor.onrender.com";
const API_URL = `${URL}/api/alertas`;

export const obtenerAlertas = async (estado) => {
  const token = localStorage.getItem("token");
  const res = await axios.get(API_URL, {
    params: estado ? { estado } : {},
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};

// ✅ body = { nota, accionTomada }
export const marcarAlertaComoRevisada = async (id, body = {}) => {
  const token = localStorage.getItem("token");
  const res = await axios.patch(`${API_URL}/${id}/revisar`, body, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};

// ✅ Marcar alerta como "en análisis"
export const marcarAlertaComoAnalizando = async (id, body = {}) => {
  const token = localStorage.getItem("token");
  const res = await axios.patch(`${API_URL}/${id}/analizando`, body, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};

// 📝 Agregar o editar nota durante análisis
export const agregarNotaAnalisis = async (id, body = {}) => {
  const token = localStorage.getItem("token");
  const res = await axios.patch(`${API_URL}/${id}/nota-analisis`, body, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};

// 🔓 Liberar caso
export const liberarAlerta = async (id) => {
  const token = localStorage.getItem("token");
  const res = await axios.patch(`${API_URL}/${id}/liberar`, {}, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};

// 🔄 Reabrir caso finalizado
export const reabrirAlerta = async (id) => {
  const token = localStorage.getItem("token");
  const res = await axios.patch(`${API_URL}/${id}/reabrir`, {}, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};

export const eliminarAlerta = async (id) => {
  const token = localStorage.getItem("token");
  const res = await axios.delete(`${API_URL}/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};

// 🚨 Crear alerta manualmente
export const crearAlertaManual = async ({ usuarioId, nombre, apellido, contenido, comentarioId }) => {
  const token = localStorage.getItem("token");
  const res = await axios.post(API_URL, { usuarioId, nombre, apellido, contenido, comentarioId }, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};

// 👁️ Marcar alerta como vista en la DB (reemplaza localStorage)
export const marcarAlertaVista = async (id) => {
  const token = localStorage.getItem("token");
  const res = await axios.post(`${API_URL}/${id}/visto`, {}, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};

// 👁️ Desmarcar alerta como vista
export const desmarcarAlertaVista = async (id) => {
  const token = localStorage.getItem("token");
  const res = await axios.delete(`${API_URL}/${id}/visto`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};