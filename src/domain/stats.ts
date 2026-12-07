import { totalRegistro, totalRegistros } from './calc';
import type { Ajustes, Categoria, FechaISO, Registro } from './types';

type Tarifa = Pick<Ajustes, 'tarifaHora'>;

export interface Cifras {
  ganado: number;
  horas: number;
  trabajos: number;
}

export interface Parte<T extends string = string> {
  clave: T;
  total: number;
  cantidad: number;
}

/** Cuántos meses abarcan las gráficas. */
export const MESES_GRAFICA = 6;

export function cifras(rs: Registro[], tarifa: Tarifa): Cifras {
  return {
    ganado: totalRegistros(rs, tarifa),
    horas: rs.reduce((s, r) => s + (r.horas ?? 0), 0),
    trabajos: rs.filter((r) => r.categoria !== 'horas').length,
  };
}

/** Claves "AAAA-MM" de los últimos n meses, del más viejo al actual. */
export function ultimosMeses(hoy: FechaISO, n = MESES_GRAFICA): string[] {
  const [a, m] = hoy.split('-').map(Number);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(a, m - n + i, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
}

export function porMes(rs: Registro[], meses: string[], tarifa: Tarifa): Parte[] {
  return meses.map((clave) => {
    const del = rs.filter((r) => r.fecha.startsWith(clave));
    return { clave, total: totalRegistros(del, tarifa), cantidad: del.length };
  });
}

/** Suma por grupo, de mayor a menor. */
function agrupar<T extends string>(rs: Registro[], claveDe: (r: Registro) => T, tarifa: Tarifa): Parte<T>[] {
  const grupos = new Map<string, Parte<T>>();
  for (const r of rs) {
    const clave = claveDe(r);
    const id = clave.trim().toLowerCase();
    const g = grupos.get(id) ?? { clave, total: 0, cantidad: 0 };
    g.total += totalRegistro(r, tarifa);
    g.cantidad += 1;
    grupos.set(id, g);
  }
  return [...grupos.values()].sort((a, b) => b.total - a.total || b.cantidad - a.cantidad);
}

export function porCategoria(rs: Registro[], tarifa: Tarifa): Parte<Categoria>[] {
  return agrupar(rs, (r) => r.categoria, tarifa);
}

/** Programas que más han sumado. Solo subtítulos y metadata, que son los que llevan nombre de programa. */
export function topProgramas(rs: Registro[], tarifa: Tarifa, n = 5): Parte[] {
  return agrupar(rs.filter((r) => r.categoria === 'subtitulos' || r.categoria === 'metadata'), (r) => r.programa, tarifa).slice(0, n);
}
