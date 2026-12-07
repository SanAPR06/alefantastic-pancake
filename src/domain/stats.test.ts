import { describe, expect, it } from 'vitest';
import { cifras, porCategoria, porMes, topProgramas, ultimosMeses } from './stats';
import type { Categoria, Registro } from './types';

let n = 0;
function r(categoria: Categoria, programa: string, fecha: string, unidades: number, precio: number, horas?: number): Registro {
  return { id: String(++n), fecha, categoria, programa, descripcion: '', idiomas: [], unidades, precioUnitario: precio, horas, creadoEn: n };
}

const tarifa = { tarifaHora: 4 };
const datos = [
  r('subtitulos', 'La llorona', '2026-11-03', 10, 3),
  r('metadata', 'la llorona ', '2026-12-01', 2, 10),
  r('subtitulos', 'Encrucijada', '2026-12-02', 4, 3),
  r('horas', 'Comentarios', '2026-12-02', 1, 0, 6),
];

describe('estadísticas', () => {
  it('suma ganado, horas y trabajos (las horas no cuentan como trabajo)', () => {
    expect(cifras(datos, tarifa)).toEqual({ ganado: 86, horas: 6, trabajos: 3 });
  });

  it('arma los últimos 6 meses cruzando el año', () => {
    expect(ultimosMeses('2027-02-15')).toEqual(['2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02']);
    expect(porMes(datos, ultimosMeses('2026-12-06', 2), tarifa).map((m) => m.total)).toEqual([30, 56]);
  });

  it('ordena por categoría y junta el mismo programa aunque cambien mayúsculas o espacios', () => {
    expect(porCategoria(datos, tarifa).map((p) => p.clave)).toEqual(['subtitulos', 'horas', 'metadata']);
    expect(topProgramas(datos, tarifa)).toEqual([
      { clave: 'La llorona', total: 50, cantidad: 2 },
      { clave: 'Encrucijada', total: 12, cantidad: 1 },
    ]);
  });
});
