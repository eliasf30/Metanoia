import React, { useState, useEffect } from "react";
import Logo from "../../assets/LOGO.png";
import { useNavigate } from "react-router";

export default function PublicNavbar({ children }) {
  const navigate = useNavigate();
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className={`navbar ${isScrolled ? "scrolled" : ""}`}>
      <div className="navbar-left" onClick={() => navigate("/")}>
        <img src={Logo} alt="Metanoia" className="logo-navbar" />
        <div className="navbar-text-div">
          <h5 className="navbar-title">Metanoia</h5>
          <p className="navbar-text">Tu espacio de bienestar emocional</p>
        </div>
      </div>
      {children && <div className="navbar-right">{children}</div>}
    </div>
  );
}