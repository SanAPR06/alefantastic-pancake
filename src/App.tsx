import { useEffect, useState } from 'react';
import { dinero, enRango, hoy, totalRegistros } from './domain/calc';
import { pedirPersistencia } from './data/db';
import { AjustesPagina } from './ui/AjustesPagina';
import { FormularioRegistro } from './ui/FormularioRegistro';
import { IconoAjustes, IconoEscudo, IconoExcel, IconoLista, IconoMas } from './ui/Iconos';
import { ListaRegistros } from './ui/ListaRegistros';
import { Resumen } from './ui/Resumen';
import { respaldoVencido } from './ui/respaldo';
import { inicioPeriodoAbierto, useAjustes, usePeriodos, useRegistros } from './ui/hooks';

type Pagina = 'registrar' | 'registros' | 'resumen' | 'ajustes';

const PAGINAS: { id: Pagina; nombre: string; Icono: (p: { size?: number }) => JSX.Element }[] = [
  { id: 'registrar', nombre: 'Anotar', Icono: IconoMas },
  { id: 'registros', nombre: 'Mis trabajos', Icono: IconoLista },
  { id: 'resumen', nombre: 'Excel', Icono: IconoExcel },
  { id: 'ajustes', nombre: 'Ajustes', Icono: IconoAjustes },
];

function fechaLarga(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('es', { day: 'numeric', month: 'long' });
}

export function App() {
  const [pagina, setPagina] = useState<Pagina>('registrar');
  const registros = useRegistros();
  const periodos = usePeriodos();
  const ajustes = useAjustes();

  useEffect(() => {
    pedirPersistencia();
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pagina]);

  if (!registros) return null;

  const inicio = inicioPeriodoAbierto(periodos, registros);
  const abiertos = registros.filter((r) => enRango(r, inicio, '9999-12-31'));
  const respaldoPendiente = respaldoVencido();
  const hoyRegistros = registros.filter((r) => r.fecha === hoy());
  const horasPeriodo = abiertos.filter((r) => r.categoria === 'horas').reduce((s, r) => s + (r.horas ?? 0), 0);
  const nombre = ajustes.nombreEmpleado.trim().split(/\s+/)[0];

  return (
    <div className="app">
      <header className="hero">
        <div className="hero-top">
          <img src="./logo.svg" alt="" width="40" height="40" />
          <div>
            <span className="hero-saludo">{nombre ? `Hola, ${nombre}` : 'Registro de Trabajo'}</span>
            <span className="hero-periodo">Periodo desde el {fechaLarga(inicio)}</span>
          </div>
        </div>
        <div className="hero-total">
          <small>Llevas en este periodo</small>
          <strong>{dinero(totalRegistros(abiertos, ajustes))}</strong>
        </div>
        <div className="hero-stats">
          <span><b>{abiertos.length}</b> trabajos</span>
          <span><b>{horasPeriodo}</b> horas</span>
          <span><b>{hoyRegistros.length}</b> hoy</span>
        </div>
      </header>

      <nav className="navegacion" aria-label="Secciones">
        {PAGINAS.map(({ id, nombre: n, Icono }) => (
          <button key={id} className={id === pagina ? 'activo' : ''} aria-current={id === pagina ? 'page' : undefined} onClick={() => setPagina(id)}>
            <Icono size={20} />
            <span>{n}</span>
          </button>
        ))}
      </nav>

      <main>
        {pagina === 'registrar' && (
          <>
            {registros.length === 0 && (
              <section className="tarjeta bienvenida">
                <h2>¡Hola! Así se usa</h2>
                <ol>
                  <li><span>1</span><p><b>Anota</b> cada trabajo cuando lo termines, aquí abajo.</p></li>
                  <li><span>2</span><p>Cuando se acabe el periodo, ve a <b>Excel</b>.</p></li>
                  <li><span>3</span><p>Toca <b>Descargar mi Excel</b>. Ya viene con el formato de siempre.</p></li>
                </ol>
              </section>
            )}
            {registros.length > 0 && respaldoPendiente && (
              <section className="tarjeta alerta">
                <span className="alerta-icono"><IconoEscudo size={20} /></span>
                <div>
                  <b>Guarda una copia de seguridad</b>
                  <p>Tus datos están solo en este aparato. Descarga una copia para no perderlos.</p>
                  <button type="button" className="secundario" onClick={() => setPagina('ajustes')}>Ir a copia de seguridad</button>
                </div>
              </section>
            )}
            <section className="tarjeta">
              <h2>Anotar un trabajo</h2>
              <FormularioRegistro ajustes={ajustes} historial={registros} />
            </section>
            <section className="tarjeta">
              <h2>Lo que anotaste hoy</h2>
              <ListaRegistros registros={hoyRegistros} historial={registros} ajustes={ajustes} vacio="Todavía no has anotado nada hoy." />
            </section>
          </>
        )}
        {pagina === 'registros' && (
          <section className="tarjeta">
            <h2>Mis trabajos de este periodo <span className="contador">{abiertos.length}</span></h2>
            <ListaRegistros registros={abiertos} historial={registros} ajustes={ajustes} vacio="Aquí aparecerán los trabajos que anotes." />
            {registros.length > abiertos.length && (
              <details className="anteriores">
                <summary>Ver trabajos de periodos anteriores ({registros.length - abiertos.length})</summary>
                <ListaRegistros registros={registros.filter((r) => r.fecha < inicio)} historial={registros} ajustes={ajustes} />
              </details>
            )}
          </section>
        )}
        {pagina === 'resumen' && <Resumen registros={registros} periodos={periodos} ajustes={ajustes} />}
        {pagina === 'ajustes' && <AjustesPagina ajustes={ajustes} />}
      </main>
      <footer className="version">v{__APP_VERSION__}</footer>
    </div>
  );
}
