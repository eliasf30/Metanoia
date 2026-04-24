import React, { useState, useEffect } from "react";
import Logo from "../../assets/LOGO.png";
import logoSinFondo from "../../assets/sin fondo.png";
import "./presentacion.css";
import { useNavigate } from "react-router";
import ManualUsuario from "../ManualUsuario/ManualUsuario";

export default function Presentacion() {
  const navigate = useNavigate();
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="inicio-landing">
      {/* Navbar */}
      <div className={`navbar ${isScrolled ? "scrolled" : ""}`}>
        <div className="navbar-left" onClick={() => navigate("/")}>
          <img src={Logo} alt="Metanoia" className="logo-navbar" />
          <div className="navbar-text-div">
            <h5 className="navbar-title">Metanoia</h5>
            <p className="navbar-text">Tu espacio de bienestar emocional</p>
          </div>
        </div>

        <div className="navbar-right pres-navbar-right">
          <ManualUsuario rol="USUARIO" />
          <div className="pres-navbar-divider" />
          <button className="pres-btn-login" onClick={() => navigate("/inicio")}>
            Iniciar sesión
          </button>
        </div>
      </div>

      {/* Hero */}
      <section className="container py-5" style={{ marginTop: "0vh" }}>
        <div className="row align-items-center">
          <div className="col-md-6 mb-4 mb-md-0">
            <h1 className="display-4 fw-bold">
              <span className="met-text-hero">
                Quiero<br />alguien con<br />quien hablar
              </span>
            </h1>
            <p className="text-muted mt-3">
              Conectá con psicólogos certificados de Córdoba, participá en foros moderados y accedé a recursos de ayuda validados.
            </p>
            <p className="text-muted mt-1">
              Metanoia está para ofrecerte el acompañamiento completo que necesitás, cuando lo necesitas!
            </p>
            <button className="met-boton btn-lg mt-3" onClick={() => navigate("/registro")}>
              Quiero Probarlo
            </button>
          </div>
          <div className="col-md-6 text-center">
            <img src={logoSinFondo} alt="Persona en terapia" className="img-fluid rounded logo-sin-fondo" />
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section className="py-5">
        <div className="container text-center mb-5">
          <h2 className="fw-bold mb-3" style={{ fontSize: "2.2rem", color: "var(--color-met-primary-dark)" }}>
            ¿Cómo funciona?
          </h2>
          <p className="text-muted" style={{ fontSize: "1.1rem" }}>
            Hacemos que comenzar terapia sea simple y accesible para todos
          </p>
        </div>
        <div className="container">
          <div className="row g-4">
            <div className="col-md-4">
              <div className="met-card h-100 text-center p-4 shadow-sm">
                <div className="met-icon-circle text-white mx-auto mb-3" style={{ backgroundColor: "var(--color-met-primary-dark)" }}>
                  <i className="bi bi-people-fill fs-3"></i>
                </div>
                <h5>Profesionales Certificados en Córdoba</h5>
                <p className="text-muted" style={{ textAlign: "justify" }}>
                  Navegá por perfiles de psicólogos matriculados y verificados. Filtrá por especialidad y ciudad. Cada profesional ha sido validado por nuestro sistema para garantizarte un espacio seguro y confiable.
                </p>
              </div>
            </div>
            <div className="col-md-4">
              <div className="met-card h-100 text-center p-4 shadow-sm">
                <div className="met-icon-circle text-white mx-auto mb-3" style={{ backgroundColor: "var(--color-met-accent-dark)" }}>
                  <i className="bi bi-calendar-event fs-3"></i>
                </div>
                <h5>Sistema Inteligente de Acompañamiento</h5>
                <p className="text-muted" style={{ textAlign: "justify" }}>
                  Nuestro sistema de detección temprana te acompaña desde el primer contacto, sugiriendo profesionales y recursos de autoayuda según tus necesidades emocionales.
                </p>
              </div>
            </div>
            <div className="col-md-4">
              <div className="met-card h-100 text-center p-4 shadow-sm">
                <div className="met-icon-circle text-white mx-auto mb-3" style={{ backgroundColor: "#b0e0e6" }}>
                  <i className="bi bi-heart-fill fs-3" style={{ color: "var(--color-met-text)" }}></i>
                </div>
                <h5>Apoyo Integral: Psicológico y Espiritual</h5>
                <p className="text-muted" style={{ textAlign: "justify" }}>
                  Accedé a un espacio único que combina contención psicológica profesional con acompañamiento espiritual. Participá en foros moderados y encontrá versículos organizados por emociones.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-dark text-white py-4 mt-5 text-center">
        <p className="mb-0">&copy; 2025 Metanoia. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}