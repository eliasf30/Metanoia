import axios from "axios";

const URL = import.meta.env.VITE_API_URL || "https://metanoia-backend-zbor.onrender.com";
const API_URL = `${URL}/api/reportes`;

function getToken() {
  return localStorage.getItem("token");
}

const crearReporte = async (data) => {
  try {
    const res = await axios.post(API_URL, data, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    return res.data;
  } catch (error) {
    console.error("Error creando reporte:", error.response?.data || error.message);
    throw error.response?.data || error;
  }
};

const obtenerReportes = async () => {
  try {
    const res = await axios.get(API_URL, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    return res.data;
  } catch (error) {
    console.error("Error al obtener reportes:", error);
    throw error.response?.data || { error: "Error al obtener reportes" };
  }
};

/**
 * Marcar reporte como atendido/finalizado (PUT /:ambito/:idObjetivo/atender)
 * Se usa para: SIN_ACCION y FINALIZADO directo desde pendiente.
 */
const marcarReporteComoAtendido = async (ambito, idObjetivo, { nota, accionTomada } = {}) => {
  try {
    const res = await axios.put(
      `${API_URL}/${ambito}/${idObjetivo}/atender`,
      { nota: nota || null, accionTomada: accionTomada || "FINALIZADO" },
      { headers: { Authorization: `Bearer ${getToken()}` } }
    );
    return res.data;
  } catch (error) {
    console.error("Error al atender reporte:", error);
    throw error;
  }
};

/**
 * Actualizar estado de análisis (PATCH /:id)
 * Se usa para: pasar a EN_ANALISIS, agregar notas, finalizar desde análisis.
 * @param {number} id - ID del reporte
 * @param {object} datos - { estadoGestion, nota, analizandoPor, analizandoPorNombre, analizandoDesde }
 */
const actualizarReporte = async (id, datos = {}) => {
  try {
    const res = await axios.patch(
      `${API_URL}/${id}`,
      datos,
      { headers: { Authorization: `Bearer ${getToken()}` } }
    );
    return res.data;
  } catch (error) {
    console.error("Error al actualizar reporte:", error);
    throw error.response?.data || error;
  }
};

const eliminarReporte = async (id) => {
  try {
    const res = await axios.delete(`${API_URL}/${id}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    return res.data;
  } catch (error) {
    console.error("Error al eliminar reporte:", error);
    throw error.response?.data || error;
  }
};

export {
  crearReporte,
  obtenerReportes,
  marcarReporteComoAtendido,
  actualizarReporte,
  eliminarReporte,
};