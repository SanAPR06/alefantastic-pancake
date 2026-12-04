import { useEffect } from 'react';

export interface Aviso {
  id: number;
  texto: string;
  tipo: 'ok' | 'error';
}

/** Notificación que baja desde arriba y se va sola. */
export function Toast({ aviso, onCerrar }: { aviso: Aviso | null; onCerrar: () => void }) {
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(onCerrar, aviso.tipo === 'ok' ? 2600 : 4000);
    return () => clearTimeout(t);
  }, [aviso, onCerrar]);

  if (!aviso) return null;
  return (
    <div key={aviso.id} role="status" className={`toast ${aviso.tipo}`} onClick={onCerrar}>
      <span className="toast-icono">{aviso.tipo === 'ok' ? '✓' : '!'}</span>
      <span>{aviso.texto}</span>
    </div>
  );
}
