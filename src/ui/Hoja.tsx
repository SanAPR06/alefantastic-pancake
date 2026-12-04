import { useEffect, useId, useState } from 'react';

interface Props {
  titulo: string;
  onCerrar: () => void;
  children: React.ReactNode;
}

/** Hoja que sube desde abajo (como en iOS). Se cierra con Cancelar, tocando fuera o con Escape. */
export function Hoja({ titulo, onCerrar, children }: Props) {
  const [cerrando, setCerrando] = useState(false);
  const idTitulo = useId();

  function cerrar() {
    if (cerrando) return;
    setCerrando(true);
    setTimeout(onCerrar, 280);
  }

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && cerrar();
    window.addEventListener('keydown', tecla);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', tecla);
    };
  }, []);

  return (
    <div className={`hoja-capa ${cerrando ? 'cerrando' : ''}`}>
      <div className="hoja-fondo" onClick={cerrar} />
      <div className="hoja" role="dialog" aria-modal="true" aria-labelledby={idTitulo}>
        <div className="hoja-asa" aria-hidden="true" />
        <header className="hoja-barra">
          <button type="button" className="boton-texto" onClick={cerrar}>Cancelar</button>
          <h2 id={idTitulo}>{titulo}</h2>
          <span />
        </header>
        <div className="hoja-cuerpo">{children}</div>
      </div>
    </div>
  );
}
