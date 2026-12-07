import { dinero, enRango, hoy } from '../domain/calc';
import { MESES_GRAFICA, cifras, porCategoria, porMes, topProgramas, ultimosMeses, type Parte } from '../domain/stats';
import type { Ajustes, Categoria, Periodo, Registro } from '../domain/types';
import { IconoCategoria } from './Iconos';
import { inicioPeriodoAbierto } from './hooks';

const NOMBRES: Record<Categoria, string> = {
  subtitulos: 'Subtítulos',
  horas: 'Horas',
  metadata: 'Metadata',
  presentacion: 'Presentaciones',
  otro: 'Otros trabajos',
};

function mes(clave: string, largo = false): string {
  const [a, m] = clave.split('-').map(Number);
  const texto = new Date(a, m - 1, 1).toLocaleDateString('es', largo ? { month: 'long', year: 'numeric' } : { month: 'short' });
  return texto.replace('.', '');
}

/** Barras horizontales: una fila por elemento, con su nombre y su monto escritos. */
function Barras({ filas }: { filas: { id: string; nombre: string; icono?: Categoria; parte: Parte }[] }) {
  const max = Math.max(...filas.map((f) => f.parte.total), 1);
  return (
    <ul className="barras">
      {filas.map((f) => (
        <li key={f.id}>
          {f.icono && <IconoCategoria categoria={f.icono} size={16} />}
          <div>
            <p>
              <span>{f.nombre}</span>
              <b>{dinero(f.parte.total)}</b>
            </p>
            <div className="barra-pista"><span style={{ width: `${(f.parte.total / max) * 100}%` }} /></div>
          </div>
        </li>
      ))}
    </ul>
  );
}

interface Props {
  registros: Registro[];
  periodos: Periodo[];
  ajustes: Ajustes;
}

export function Estadisticas({ registros, periodos, ajustes }: Props) {
  if (!registros.length) {
    return <p className="vacio">Cuando anotes trabajos, aquí verás cuánto llevas y en qué.</p>;
  }

  const inicio = inicioPeriodoAbierto(periodos, registros);
  const actual = cifras(registros.filter((r) => enRango(r, inicio, '9999-12-31')), ajustes);
  const anterior = [...periodos].sort((a, b) => b.hasta.localeCompare(a.hasta))[0];
  const antes = anterior && cifras(registros.filter((r) => enRango(r, anterior.desde, anterior.hasta)), ajustes);

  const meses = ultimosMeses(hoy());
  const recientes = registros.filter((r) => meses.includes(r.fecha.slice(0, 7)));
  const mensual = porMes(recientes, meses, ajustes);
  const maximo = Math.max(...mensual.map((m) => m.total), 1);

  const tarjetas = [
    { nombre: 'Ganado (estimado)', valor: dinero(actual.ganado), previo: antes && dinero(antes.ganado) },
    { nombre: 'Horas anotadas', valor: String(actual.horas), previo: antes && String(antes.horas) },
    { nombre: 'Trabajos', valor: String(actual.trabajos), previo: antes && String(antes.trabajos) },
  ];

  return (
    <div className="stats">
      <section className="cifras" aria-label="Este periodo">
        {tarjetas.map((t) => (
          <div className="tarjeta" key={t.nombre}>
            <span>{t.nombre}</span>
            <strong>{t.valor}</strong>
            <small>{t.previo != null ? `Periodo anterior: ${t.previo}` : 'Este periodo'}</small>
          </div>
        ))}
      </section>

      <section className="tarjeta ancha">
        <h2>Ganado por mes</h2>
        <ol className="columnas">
          {mensual.map((m, i) => {
            const fijo = m.total > 0 && (m.total === maximo || i === mensual.length - 1);
            return (
              <li key={m.clave} tabIndex={0} className={fijo ? 'fijo' : ''} aria-label={`${mes(m.clave, true)}: ${dinero(m.total)}`}>
                <div className="columna-area">
                  <span className="columna-valor" style={{ bottom: `${(m.total / maximo) * 100}%` }}>{dinero(m.total)}</span>
                  <span className="columna" style={{ height: `${(m.total / maximo) * 100}%` }} />
                </div>
                <span className="columna-mes">{mes(m.clave)}</span>
              </li>
            );
          })}
        </ol>
        <details className="ver-tabla">
          <summary>Ver los números</summary>
          <table>
            <tbody>
              {mensual.map((m) => (
                <tr key={m.clave}><th scope="row">{mes(m.clave, true)}</th><td>{dinero(m.total)}</td></tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>

      <section className="tarjeta">
        <h2>En qué trabajas</h2>
        <p className="ayuda">Últimos {MESES_GRAFICA} meses</p>
        <Barras filas={porCategoria(recientes, ajustes).map((p) => ({ id: p.clave, nombre: NOMBRES[p.clave], icono: p.clave, parte: p }))} />
      </section>

      <section className="tarjeta">
        <h2>Tus programas principales</h2>
        <p className="ayuda">Últimos {MESES_GRAFICA} meses, subtítulos y metadata</p>
        <Barras filas={topProgramas(recientes, ajustes).map((p) => ({ id: p.clave, nombre: p.clave, parte: p }))} />
      </section>

      <p className="ayuda ancha">El dinero es un estimado con los precios de la app. El pago real lo pone la jefa.</p>
    </div>
  );
}
