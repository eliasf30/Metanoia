export default function BotonChatear({ usuarioDestino, abrirChat }) {
  const handleClick = (e) => {
    e.stopPropagation(); // evita que el click llegue al div padre
    abrirChat(usuarioDestino); // abrir ventana de chat
  };

  return (
    // Se usa la clase Metanoia para el gradiente pastel
    <button className="met-btn-submit" onClick={handleClick}>
      Enviar Mensaje 💬
    </button>
  );
}
