import type { PanelAction, PanelLoad, SqlDatabase } from '@hark/sdk';

const MAX_BYTES = 400000;

function idOk(id: unknown): id is string {
  return typeof id === 'string' && /^[a-z0-9-]{1,64}$/.test(id);
}

export const load: PanelLoad = async (db: SqlDatabase, hark) => {
  const scripts = (await db.query('SELECT id, data FROM scripts ORDER BY updated')) as { id: string; data: string }[];
  const takes = (await db.query('SELECT id, script_id, data, created FROM takes ORDER BY created DESC LIMIT 200')) as {
    id: string; script_id: string; data: string; created: number;
  }[];
  return {
    isOwner: hark.run.actor().kind === 'owner',
    scripts: scripts.map((r) => ({ id: r.id, ...JSON.parse(r.data) })),
    takes: takes.map((r) => ({ id: r.id, scriptId: r.script_id, created: r.created, ...JSON.parse(r.data) })),
  };
};

const saveScript: PanelAction = async (db, input: any, hark) => {
  if (!idOk(input?.id)) return hark.run.refuse('That script needs a valid id.');
  if (!input.data || typeof input.data.title !== 'string' || !input.data.title.trim()) return hark.run.refuse('Give the script a title.');
  const json = JSON.stringify(input.data);
  if (json.length > MAX_BYTES) return hark.run.refuse('That script is too long to save.');
  await db.run(
    'INSERT INTO scripts (id, data, updated) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated = excluded.updated',
    input.id, json, Date.now(),
  );
};

const deleteScript: PanelAction = async (db, input: any, hark) => {
  if (!idOk(input?.id)) return hark.run.refuse('Unknown script.');
  await db.run('DELETE FROM scripts WHERE id = ?', input.id);
};

const saveTake: PanelAction = async (db, input: any, hark) => {
  if (!idOk(input?.id) || !idOk(input?.script_id)) return hark.run.refuse('That take needs a valid id.');
  const json = JSON.stringify(input.data ?? {});
  if (json.length > MAX_BYTES) return hark.run.refuse('That take is too large to save.');
  await db.run(
    'INSERT INTO takes (id, script_id, data, created) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data',
    input.id, input.script_id, json, Date.now(),
  );
};

const deleteTake: PanelAction = async (db, input: any, hark) => {
  if (!idOk(input?.id)) return hark.run.refuse('Unknown take.');
  await db.run('DELETE FROM takes WHERE id = ?', input.id);
};

export const actions = { save_script: saveScript, delete_script: deleteScript, save_take: saveTake, delete_take: deleteTake };
