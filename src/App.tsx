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

const PAGINAS: { id: Pagina; nombre: string; titulo: string; Icono: (p: { size?: number }) => JSX.Element }[] = [
  { id: 'registrar', nombre: 'Anotar', titulo: 'Anotar', Icono: IconoMas },
  { id: 'registros', nombre: 'Trabajos', titulo: 'Mis trabajos', Icono: IconoLista },
  { id: 'resumen', nombre: 'Excel', titulo: 'Mi Excel', Icono: IconoExcel },
  { id: 'ajustes', nombre: 'Ajustes', titulo: 'Ajustes', Icono: IconoAjustes },
];

function fechaLarga(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('es', { day: 'numeric', month: 'long' });
}

/** true cuando el título grande ya salió de la pantalla (como en iOS). */
function useScrolled(limite = 44): boolean {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const revisar = () => setScrolled(window.scrollY > limite);
    revisar();
    window.addEventListener('scroll', revisar, { passive: true });
    return () => window.removeEventListener('scroll', revisar);
  }, [limite]);
  return scrolled;
}

export function App() {
  const [pagina, setPagina] = useState<Pagina>('registrar');
  const registros = useRegistros();
  const periodos = usePeriodos();
  const ajustes = useAjustes();
  const scrolled = useScrolled();

  useEffect(() => {
    pedirPersistencia();
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pagina]);

  if (!registros) return null;

  const actual = PAGINAS.find((p) => p.id === pagina)!;
  const indice = PAGINAS.indexOf(actual);
  const inicio = inicioPeriodoAbierto(periodos, registros);
  const abiertos = registros.filter((r) => enRango(r, inicio, '9999-12-31'));
  const respaldoPendiente = respaldoVencido();
  const hoyRegistros = registros.filter((r) => r.fecha === hoy());
  const horasPeriodo = abiertos.filter((r) => r.categoria === 'horas').reduce((s, r) => s + (r.horas ?? 0), 0);
  const nombre = ajustes.nombreEmpleado.trim().split(/\s+/)[0];

  const widget = (
    <section className="widget">
      <div className="widget-top">
        <img src="./logo.svg" alt="" width="34" height="34" />
        <div>
          <span className="widget-saludo">{nombre ? `Hola, ${nombre}` : 'Este periodo'}</span>
          <span className="widget-periodo">Desde el {fechaLarga(inicio)}</span>
        </div>
      </div>
      <strong className="widget-total">{dinero(totalRegistros(abiertos, ajustes))}</strong>
      <div className="widget-stats">
        <span><b>{abiertos.length}</b>trabajos</span>
        <span><b>{horasPeriodo}</b>horas</span>
        <span><b>{hoyRegistros.length}</b>hoy</span>
      </div>
    </section>
  );

  return (
    <div className="app">
      <div className="fondo-deco" aria-hidden="true"><span /><span /><span /></div>

      <header className={`barra-superior ${scrolled ? 'con-vidrio' : ''}`}>
        <span className="barra-titulo">{actual.titulo}</span>
      </header>

      <main key={pagina} className="pagina">
        <h1 className="titulo-grande">{actual.titulo}</h1>

        {pagina === 'registrar' && (
          <>
            {widget}
            {registros.length === 0 && (
              <section className="grupo bienvenida">
                <h2>¡Hola! Así se usa</h2>
                <ol>
                  <li><span>1</span><p><b>Anota</b> cada trabajo cuando lo termines, aquí abajo.</p></li>
                  <li><span>2</span><p>Cuando se acabe el periodo, ve a <b>Excel</b>.</p></li>
                  <li><span>3</span><p>Toca <b>Descargar mi Excel</b>. Ya viene con el formato de siempre.</p></li>
                </ol>
              </section>
            )}
            {registros.length > 0 && respaldoPendiente && (
              <section className="grupo alerta">
                <span className="alerta-icono"><IconoEscudo size={20} /></span>
                <div>
                  <b>Guarda una copia de seguridad</b>
                  <p>Tus datos están solo en este aparato. Descarga una copia para no perderlos.</p>
                  <button type="button" className="secundario" onClick={() => setPagina('ajustes')}>Ir a copia de seguridad</button>
                </div>
              </section>
            )}
            <h2 className="encabezado-grupo">Nuevo trabajo</h2>
            <section className="grupo">
              <FormularioRegistro ajustes={ajustes} historial={registros} />
            </section>
            <h2 className="encabezado-grupo">Hoy</h2>
            <ListaRegistros registros={hoyRegistros} historial={registros} ajustes={ajustes} vacio="Todavía no has anotado nada hoy." />
          </>
        )}

        {pagina === 'registros' && (
          <>
            {widget}
            <h2 className="encabezado-grupo">Este periodo · {abiertos.length}</h2>
            <ListaRegistros registros={abiertos} historial={registros} ajustes={ajustes} vacio="Aquí aparecerán los trabajos que anotes." />
            {registros.length > abiertos.length && (
              <details className="anteriores">
                <summary>Periodos anteriores ({registros.length - abiertos.length})</summary>
                <ListaRegistros registros={registros.filter((r) => r.fecha < inicio)} historial={registros} ajustes={ajustes} />
              </details>
            )}
          </>
        )}

        {pagina === 'resumen' && <Resumen registros={registros} periodos={periodos} ajustes={ajustes} />}
        {pagina === 'ajustes' && <AjustesPagina ajustes={ajustes} />}

        <footer className="version">v{__APP_VERSION__}</footer>
      </main>

      <nav className="tabbar" aria-label="Secciones" style={{ '--i': indice } as React.CSSProperties}>
        <span className="tabbar-indicador" aria-hidden="true" />
        {PAGINAS.map(({ id, nombre: n, Icono }) => (
          <button key={id} className={id === pagina ? 'activo' : ''} aria-current={id === pagina ? 'page' : undefined} onClick={() => setPagina(id)}>
            <Icono size={22} />
            <span>{n}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
