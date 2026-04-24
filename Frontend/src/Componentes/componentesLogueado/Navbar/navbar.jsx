import { useAuth } from "../../../context/useAuth";
import "./navbar.css";
import Logo from "../../../assets/LOGO.png";
import { useNavigate } from "react-router";
import preview from "../../../images/preview.png";
import { useEffect, useState } from "react";
import { obtenerAlertas } from "../../../services/alertaServices.js";
import AyudaInmediata from "../../AyudaInmediata/AyudaInmediata";
import ManualUsuario from "../../ManualUsuario/ManualUsuario";

function Navbar() {
  const { usuario, logout } = useAuth();
  const URL = import.meta.env.VITE_API_URL;
  const navigate = useNavigate();
  const [alertasPendientes, setAlertasPendientes] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);

  const esAdmin     = usuario?.rol === "ADMIN";
  const esPsicologo = usuario?.rol === "PSICOLOGO";
  const esUsuario   = usuario?.rol === "USUARIO";

  useEffect(() => {
    if (!esAdmin && !esPsicologo) return;

    // ✅ sin ver = nadie lo vio (compartido entre todos los profesionales)
    const calcularSinVer = (alertas) => {
      const sinVer = alertas.filter((a) => (a.vistoPor || []).length === 0).length;
      setAlertasPendientes(sinVer);
    };

    const cargarAlertas = async () => {
      try {
        const alertas = await obtenerAlertas();
        calcularSinVer(alertas);
      } catch (error) {
        console.error("Error cargando alertas:", error);
      }
    };

    cargarAlertas();
    const intervalo = setInterval(cargarAlertas, 10000);

    window.addEventListener("alerta:resuelta", cargarAlertas);
    window.addEventListener("alerta:vista", cargarAlertas);

    return () => {
      clearInterval(intervalo);
      window.removeEventListener("alerta:resuelta", cargarAlertas);
      window.removeEventListener("alerta:vista", cargarAlertas);
    };
  }, [esAdmin, esPsicologo]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className={`navbar ${isScrolled ? "scrolled" : ""}`}>
      <div className="navbar-left" onClick={() => navigate("/principal")}>
        <img src={Logo} className="logo-navbar" alt="Metanoia logo" />
        <div className="navbar-text-div">
          <h5 className="navbar-title">Metanoia</h5>
          <p className="navbar-text">Tu espacio de bienestar emocional</p>
        </div>
      </div>

      <div className="navbar-right">
        <AyudaInmediata />

        {(esUsuario || esPsicologo) && (
          <ManualUsuario rol={usuario?.rol} />
        )}

        {(esAdmin || esPsicologo) && (
          <button
            className="btn-alertas"
            onClick={() => navigate("/alertas")}
            title="Ver alertas de contenido"
          >
            <i className="bi bi-exclamation-circle fs-3"></i>
            {alertasPendientes > 0 && (
              <span className="badge-alerta">{alertasPendientes}</span>
            )}
          </button>
        )}

        {esAdmin && (
          <button
            className="btn-admin"
            onClick={() => navigate("/admin")}
            title="Panel de administración"
          >
            <i className="bi bi-speedometer2 fs-3"></i>
          </button>
        )}

        <div
          className="user-button"
          style={{ cursor: "pointer" }}
          onClick={() => navigate(`/usuarios/${usuario.id}`)}
        >
          <img
            src={usuario.avatar ? (usuario.avatar.startsWith("http") ? usuario.avatar : `${URL}/${usuario.avatar}`) : preview}
            alt="avatar"
            className="principal-avatar"
          />
          <div className="user-details-wrap">
            <span className="principal-nombre">
              {usuario.nombre} {usuario.apellido}
            </span>
            <button onClick={logout} className="principal-logout">
              Cerrar sesión
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Navbar;