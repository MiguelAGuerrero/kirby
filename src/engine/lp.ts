/**
 * Tiny row-wise LP/MIP builder on top of the HiGHS persistent model API.
 * Columns and rows are added by name; stages change the objective and add "lock" rows.
 */
import type { Highs } from "./highs";

export interface Col {
  name: string;
  lb: number;
  ub: number;
  integer: boolean;
}

export interface Row {
  name: string;
  lb: number;
  ub: number;
  entries: Map<number, number>;
}

export class LpBuilder {
  cols: Col[] = [];
  rows: Row[] = [];
  private colIndex = new Map<string, number>();

  addCol(name: string, lb: number, ub: number, integer = false): number {
    if (this.colIndex.has(name)) throw new Error(`duplicate column ${name}`);
    const i = this.cols.length;
    this.cols.push({ name, lb, ub, integer });
    this.colIndex.set(name, i);
    return i;
  }

  col(name: string): number | undefined {
    return this.colIndex.get(name);
  }

  addRow(name: string, entries: Array<[number, number]> | Map<number, number>, lb: number, ub: number): number {
    const m = new Map<number, number>();
    for (const [c, v] of entries) {
      if (v === 0 || !Number.isFinite(v)) continue;
      m.set(c, (m.get(c) ?? 0) + v);
    }
    this.rows.push({ name, lb, ub, entries: m });
    return this.rows.length - 1;
  }

  toModel(highs: Highs, cost: Float64Array) {
    const inf = highs.infinity;
    const starts: number[] = [0];
    const indices: number[] = [];
    const values: number[] = [];
    for (const r of this.rows) {
      for (const [c, v] of r.entries) {
        indices.push(c);
        values.push(v);
      }
      starts.push(indices.length);
    }
    const clamp = (x: number) => (x === Infinity ? inf : x === -Infinity ? -inf : x);
    return highs.createModel({
      numCols: this.cols.length,
      numRows: this.rows.length,
      colCost: cost,
      colLower: this.cols.map((c) => clamp(c.lb)),
      colUpper: this.cols.map((c) => clamp(c.ub)),
      rowLower: this.rows.map((r) => clamp(r.lb)),
      rowUpper: this.rows.map((r) => clamp(r.ub)),
      matrix: { format: "csr", numRows: this.rows.length, numCols: this.cols.length, starts, indices, values },
      integrality: this.cols.map((c) => (c.integer ? 1 : 0)) as (0 | 1)[],
    });
  }
}
