import type { IndexableTypePart, Table } from 'dexie';
import type { Entry } from '../domain/diary';
import { db, storedEntry, withOccasion } from './db';

const format = 'hamster';
const versionBeforeOccasions = 1;

type Tables = Record<string, unknown[]>;
type Backup = { format: string; version: number; tables: Tables };
type KeyedRow = [IndexableTypePart, unknown];

export async function exportAll(): Promise<Blob> {
  const tables = await db.transaction('r', db.tables, readTables);
  const version = db.verno;
  const backup: Backup = { format, version, tables };
  const json = JSON.stringify(backup);
  const parts = [json];
  const options = { type: 'application/json' };
  return new Blob(parts, options);
}

export async function importAll(file: Blob): Promise<void> {
  const text = await file.text();
  const tableNames = db.tables.map((table) => table.name);
  const parsed = parseBackup(text, tableNames);
  const tables = withFoodIds(parsed);
  await db.transaction('rw', db.tables, () => replaceTables(tables));
}

async function readTables(): Promise<Tables> {
  const tables: Tables = {};
  for (const table of db.tables) tables[table.name] = await readRows(table);
  return tables;
}

async function readRows(table: Table): Promise<unknown[]> {
  const values = await table.toArray();
  if (hasInboundKeys(table)) return values;
  const keys = await table.toCollection().primaryKeys();
  return keys.map((key, index): KeyedRow => [key, values[index]]);
}

async function replaceTables(tables: Tables): Promise<void> {
  for (const table of db.tables) {
    await table.clear();
    await addRows(table, tables[table.name]);
  }
}

async function addRows(table: Table, rows: unknown[]): Promise<void> {
  if (hasInboundKeys(table)) {
    await table.bulkAdd(rows);
    return;
  }
  const keyedRows = rows as KeyedRow[];
  const keys = keyedRows.map(([key]) => key);
  const values = keyedRows.map(([, value]) => value);
  await table.bulkAdd(values, keys);
}

function hasInboundKeys(table: Table): boolean {
  return table.schema.primKey.keyPath !== null;
}

function parseBackup(text: string, tableNames: string[]): Tables {
  const backup = JSON.parse(text) as Partial<Backup> | null;
  const tables = backup?.tables ?? {};
  const names = Object.keys(tables).sort().join();
  const expectedNames = [...tableNames].sort().join();
  const version = backup?.version ?? 0;
  const knownVersion = Number.isInteger(version) && version >= versionBeforeOccasions && version <= db.verno;
  const valid =
    backup?.format === format &&
    knownVersion &&
    names === expectedNames &&
    Object.values(tables).every(Array.isArray);
  if (!valid) throw new Error('Not a Hamster backup');
  return version === versionBeforeOccasions ? withOccasions(tables) : tables;
}

function withOccasions(tables: Tables): Tables {
  const entries = tables.entries as { time: string }[];
  const upgraded = entries.map(withOccasion);
  return { ...tables, entries: upgraded };
}

function withFoodIds(tables: Tables): Tables {
  const entries = tables.entries as Entry[];
  const stored = entries.map(storedEntry);
  return { ...tables, entries: stored };
}
