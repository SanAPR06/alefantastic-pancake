import { useState } from 'react';
import { dinero, fechaCorta, hoy, nuevoId, totalRegistro } from '../domain/calc';
import type { Ajustes, Registro } from '../domain/types';
import { borrarRegistro, guardarRegistro } from '../data/db';
import { FormularioRegistro } from './FormularioRegistro';
import { IconoCategoria } from './Iconos';

const IDIOMA_CORTO = { eng: 'ENG', eng_cc: 'ENG CC', cze_eng: 'Czech-eng', spa: 'SPA' } as const;

const cantidad = (r: Registro) => (r.unidades > 1 ? ` · ${r.unidades} × ${dinero(r.precioUnitario)}` : '');

function detalle(r: Registro): string {
  switch (r.categoria) {
    case 'subtitulos':
      return `${r.descripcion} · ${r.idiomas.map((i) => IDIOMA_CORTO[i]).join('+') || '—'} · ${r.unidades} × ${dinero(r.precioUnitario)}`;
    case 'horas':
      return `${r.horas} h`;
    case 'metadata':
      return `Metadata${cantidad(r)}`;
    case 'presentacion':
      return `Presentación${cantidad(r)}`;
    case 'otro':
      return `${r.descripcion || 'Otro trabajo'}${cantidad(r)}`;
  }
}

interface Props {
  registros: Registro[];
  historial: Registro[];
  ajustes: Ajustes;
  vacio?: string;
  /** Se llama al guardar un cambio (para mostrar el aviso). */
  onGuardado?: (r: Registro) => void;
}

export function ListaRegistros({ registros, historial, ajustes, vacio = 'No hay registros.', onGuardado }: Props) {
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [abiertoId, setAbiertoId] = useState<string | null>(null);

  if (!registros.length) return <p className="vacio">{vacio}</p>;

  async function borrar(r: Registro) {
    if (!confirm(`¿Seguro que quieres borrar este trabajo?

${r.programa} — ${detalle(r)}`)) return;
    await borrarRegistro(r.id);
  }

  async function repetir(r: Registro) {
    await guardarRegistro({ ...r, id: nuevoId(), fecha: hoy(), creadoEn: Date.now() });
    setAbiertoId(null);
  }

  return (
    <ul className="lista">
      {registros.map((r, i) =>
        editandoId === r.id ? (
          <li key={r.id} className="editando">
            <FormularioRegistro ajustes={ajustes} historial={historial} editando={r} onGuardado={(g) => { setEditandoId(null); onGuardado?.(g); }} />
            <button type="button" className="boton-texto" onClick={() => setEditandoId(null)}>Cancelar, no cambiar nada</button>
          </li>
        ) : (
          <li key={r.id} className={abiertoId === r.id ? 'abierto' : ''} style={{ '--n': Math.min(i, 12) } as React.CSSProperties}>
            <button
              type="button" className="fila-lista" aria-expanded={abiertoId === r.id}
              onClick={() => setAbiertoId(abiertoId === r.id ? null : r.id)}
            >
              <IconoCategoria categoria={r.categoria} />
              <span className="info">
                <b>{r.programa}</b>
                <small>{detalle(r)}{r.nota ? ` · ${r.nota}` : ''}</small>
              </span>
              <span className="lado">
                <span className="monto">{dinero(totalRegistro(r, ajustes))}</span>
                <span className="fecha">{fechaCorta(r.fecha)}</span>
              </span>
              <span className="chevron" aria-hidden="true">›</span>
            </button>
            <div className="acciones-envoltura">
              <div className="acciones">
                <button type="button" onClick={() => { setEditandoId(r.id); setAbiertoId(null); }}>Cambiar</button>
                <button type="button" onClick={() => repetir(r)}>Repetir hoy</button>
                <button type="button" className="peligro" onClick={() => borrar(r)}>Borrar</button>
              </div>
            </div>
          </li>
        ),
      )}
    </ul>
  );
}
