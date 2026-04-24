import axios from "axios";

// ✅ URL de Render (Sin barra al final para evitar errores de concatenación)
const URL = import.meta.env.VITE_API_URL || "https://metanoia-backend-zbor.onrender.com";
const BASE_URL = URL.endsWith('/') ? URL.slice(0, -1) : URL;
const API_URL = `${BASE_URL}/api/usuarios`;

// 🔹 Ping al backend para despertarlo (cold start de Render)
// Se llama ANTES de registrar, para que el servidor esté listo cuando llegue el form.
const pingBackend = async () => {
  try {
    await axios.get(`${API_URL}/ping`, { timeout: 8000 });
    console.log("🏓 Backend despierto");
  } catch {
    // Si falla el ping no importa — la solicitud de registro igual se intenta.
    console.warn("⚠️ Ping al backend falló, continuando igual...");
  }
};

// 🔹 Crear usuario
const crearUsuario = async (formData) => {
  try {
    const res = await axios.post(API_URL, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  } catch (error) {
    console.error("Error creando usuario:", error.response?.data || error.message);
    throw error;
  }
};

// 🔹 Login de usuario
const loginUsuario = async (data) => {
  try {
    const response = await axios.post(`${API_URL}/login`, data);
    return response.data;
  } catch (error) {
    console.error("Error en loginUsuario:", error.response?.data || error.message);
    throw error.response?.data || error;
  }
};

// 🔹 Verificar correo electrónico
const verificarEmail = async (token) => {
  try {
    const response = await axios.get(`${API_URL}/verificar-correo/${token}`);
    return response.data;
  } catch (error) {
    console.error("Error al verificar correo:", error.response?.data || error.message);
    throw error.response?.data || error;
  }
};

// 🔹 Reenviar correo de verificación
const reenviarEmail = async (email) => {
  try {
    const response = await axios.post(`${API_URL}/reenviar-verificacion`, { email });
    return response.data;
  } catch (error) {
    console.error("Error al reenviar correo:", error);
    throw error;
  }
};

// 🔹 Obtener todos los psicólogos
const obtenerPsicologos = async () => {
  try {
    const token = localStorage.getItem("token");
    const response = await axios.get(`${API_URL}/psicologos`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    return response.data;
  } catch (error) {
    console.error("Error al obtener psicólogos:", error);
    throw error;
  }
};

// 🔹 Obtener un usuario por ID
const obtenerUsuario = async (id) => {
  try {
    const token = localStorage.getItem("token");
    const response = await axios.get(`${API_URL}/${id}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    return response.data;
  } catch (error) {
    console.error("Error al buscar el usuario:", error);
    throw error;
  }
};

// 🔹 Actualizar usuario
const actualizarUsuario = async (id, formData) => {
  try {
    const token = localStorage.getItem("token");
    const res = await axios.put(`${API_URL}/${id}`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
      },
    });
    return res.data;
  } catch (error) {
    console.error("Error al actualizar usuario:", error);
    throw error;
  }
};

// 🔹 Obtener estado anónimo
const obtenerEstadoAnonimo = async (id) => {
  try {
    const token = localStorage.getItem("token");
    const { data } = await axios.get(`${API_URL}/anonimo/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return data;
  } catch (error) {
    console.error("Error al obtener estado anónimo:", error);
    throw error;
  }
};

// 🔹 Actualizar estado anónimo
const actualizarEstadoAnonimo = async (usuarioId, estado) => {
  try {
    const token = localStorage.getItem("token");
    const { data } = await axios.put(
      `${API_URL}/anonimo/${usuarioId}`,
      { usuarioAnonimo: estado },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return data;
  } catch (error) {
    console.error("Error al actualizar estado anónimo:", error);
    throw error;
  }
};

/**
 * 🔒 Bloquear / Desbloquear usuario (toggle)
 */
const bloquearUsuario = async (id) => {
  try {
    const token = localStorage.getItem("token");
    const res = await axios.put(`${API_URL}/${id}/bloquear`, {}, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data;
  } catch (error) {
    console.error("Error al bloquear/desbloquear usuario:", error.response?.data || error.message);
    throw error.response?.data || error;
  }
};

// 🔹 Alias legacy por compatibilidad (apunta a la misma ruta /bloquear)
const banearUsuario = bloquearUsuario;

// 🔹 Eliminar usuario y todo su contenido (solo ADMIN)
const eliminarUsuario = async (id) => {
  try {
    const token = localStorage.getItem("token");
    const res = await axios.delete(`${API_URL}/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data;
  } catch (error) {
    console.error("Error al eliminar usuario:", error.response?.data || error.message);
    throw error.response?.data || error;
  }
};

export {
  pingBackend,
  crearUsuario,
  loginUsuario,
  verificarEmail,
  reenviarEmail,
  obtenerPsicologos,
  obtenerUsuario,
  actualizarUsuario,
  obtenerEstadoAnonimo,
  actualizarEstadoAnonimo,
  bloquearUsuario,
  banearUsuario,
  eliminarUsuario,
};