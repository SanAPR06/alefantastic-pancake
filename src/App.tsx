import { useCallback, useEffect, useState } from 'react';
import { dinero, enRango, hoy, totalRegistros } from './domain/calc';
import type { Registro } from './domain/types';
import { actualizarPrecios, pedirPersistencia } from './data/db';
import { AjustesPagina } from './ui/AjustesPagina';
import { Estadisticas } from './ui/Estadisticas';
import { FormularioRegistro, textoGuardado } from './ui/FormularioRegistro';
import { Hoja } from './ui/Hoja';
import { IconoAjustes, IconoCasa, IconoEscudo, IconoExcel, IconoGrafica, IconoLista, IconoMas } from './ui/Iconos';
import { ListaRegistros } from './ui/ListaRegistros';
import { Resumen } from './ui/Resumen';
import { Toast, type Aviso } from './ui/Toast';
import { respaldoVencido } from './ui/respaldo';
import { inicioPeriodoAbierto, useAjustes, usePeriodos, useRegistros } from './ui/hooks';

type Pagina = 'registrar' | 'registros' | 'stats' | 'resumen' | 'ajustes';

const PAGINAS: { id: Pagina; nombre: string; titulo: string; Icono: (p: { size?: number }) => JSX.Element }[] = [
  { id: 'registrar', nombre: 'Inicio', titulo: 'Hoy', Icono: IconoCasa },
  { id: 'registros', nombre: 'Trabajos', titulo: 'Mis trabajos', Icono: IconoLista },
  { id: 'stats', nombre: 'Resumen', titulo: 'Resumen', Icono: IconoGrafica },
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
  const [hojaAbierta, setHojaAbierta] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const registros = useRegistros();
  const periodos = usePeriodos();
  const ajustes = useAjustes();
  const scrolled = useScrolled();

  const cerrarAviso = useCallback(() => setAviso(null), []);
  const avisarGuardado = useCallback((r: Registro) => {
    setAviso({ id: Date.now(), texto: textoGuardado(r), tipo: 'ok' });
  }, []);

  useEffect(() => {
    pedirPersistencia();
    actualizarPrecios();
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

  return (
    <div className="app">
      <div className="fondo-deco" aria-hidden="true"><span /><span /><span /></div>

      <header className={`barra-superior ${scrolled ? 'con-vidrio' : ''}`}>
        <span className="barra-titulo">{actual.titulo}</span>
      </header>

      <main key={pagina} className="pagina">
        <h1 className="titulo-grande">{actual.titulo}</h1>

        {pagina === 'registrar' && (
          <div className="inicio">
            <div className="inicio-izq">
            <section className="widget">
              <div className="widget-top">
                <span className="widget-saludo">{nombre ? `Hola, ${nombre}` : 'Este periodo'}</span>
                <span className="widget-periodo">desde el {fechaLarga(inicio)}</span>
              </div>
              <strong className="widget-total">{dinero(totalRegistros(abiertos, ajustes))}</strong>
              <div className="widget-stats">
                <span><b>{abiertos.length}</b> trabajos</span>
                <span><b>{horasPeriodo}</b> horas</span>
              </div>
            </section>

            <button type="button" className="primario boton-anotar" onClick={() => setHojaAbierta(true)}>
              <IconoMas size={22} />
              Anotar trabajo
            </button>

            {registros.length > 0 && respaldoPendiente && (
              <button type="button" className="aviso-respaldo" onClick={() => setPagina('ajustes')}>
                <span className="alerta-icono"><IconoEscudo size={18} /></span>
                <span>Guarda una copia de seguridad de tus datos</span>
                <span className="chevron" aria-hidden="true">›</span>
              </button>
            )}
            </div>

            <div className="inicio-der">
            {registros.length === 0 ? (
              <section className="grupo bienvenida">
                <h2>¡Hola! Así se usa</h2>
                <ol>
                  <li><span>1</span><p>Toca <b>Anotar trabajo</b> cada vez que termines algo.</p></li>
                  <li><span>2</span><p>Cuando se acabe el periodo, ve a <b>Excel</b>.</p></li>
                  <li><span>3</span><p>Toca <b>Descargar mi Excel</b>. Ya viene con el formato de siempre.</p></li>
                </ol>
              </section>
            ) : (
              <>
                <h2 className="encabezado-grupo">Anotado hoy</h2>
                <ListaRegistros
                  registros={hoyRegistros} historial={registros} ajustes={ajustes} onGuardado={avisarGuardado}
                  vacio="Todavía no has anotado nada hoy."
                />
              </>
            )}
            </div>
          </div>
        )}

        {pagina === 'registros' && (
          <>
            <h2 className="encabezado-grupo primero">Este periodo · {abiertos.length}</h2>
            <ListaRegistros registros={abiertos} historial={registros} ajustes={ajustes} onGuardado={avisarGuardado} vacio="Aquí aparecerán los trabajos que anotes." />
            {registros.length > abiertos.length && (
              <details className="anteriores">
                <summary>Periodos anteriores ({registros.length - abiertos.length})</summary>
                <ListaRegistros registros={registros.filter((r) => r.fecha < inicio)} historial={registros} ajustes={ajustes} onGuardado={avisarGuardado} />
              </details>
            )}
          </>
        )}

        {pagina === 'stats' && <Estadisticas registros={registros} periodos={periodos} ajustes={ajustes} />}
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

      {hojaAbierta && (
        <Hoja titulo="Nuevo trabajo" onCerrar={() => setHojaAbierta(false)}>
          <FormularioRegistro
            ajustes={ajustes} historial={registros}
            onGuardado={(r) => { setHojaAbierta(false); avisarGuardado(r); }}
          />
        </Hoja>
      )}

      <Toast aviso={aviso} onCerrar={cerrarAviso} />
    </div>
  );
}
