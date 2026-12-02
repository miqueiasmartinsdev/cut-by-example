// Data access for the library: "supabase" (REST + private storage) or "local" (folder written by cbe_library.py).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const env = process.env;
const BUCKET = env.CBE_BUCKET || 'cbe-library';

class LocalStore {
	constructor() { this.root = path.resolve(env.CBE_LOCAL_LIBRARY || path.join(os.homedir(), '.cut-by-example', 'library')); }
	async rows(table, filter = {}) {
		const f = path.join(this.root, '_db', `${table}.json`);
		const all = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : [];
		return all.filter((r) => Object.entries(filter).every(([k, v]) => v === undefined || r[k] === v));
	}
	async update(table, match, values) {
		const f = path.join(this.root, '_db', `${table}.json`); const all = JSON.parse(fs.readFileSync(f, 'utf8'));
		for (const r of all) if (Object.entries(match).every(([k, v]) => r[k] === v)) Object.assign(r, values);
		fs.writeFileSync(f, JSON.stringify(all));
	}
	async bytes(p) { return fs.readFileSync(path.join(this.root, p)); }
	async url(p) { return 'file:///' + path.join(this.root, p).replace(/\\/g, '/'); }
}

class SupabaseStore {
	constructor() {
		this.base = (env.SUPABASE_URL || '').replace(/\/$/, ''); this.key = env.SUPABASE_SERVICE_ROLE_KEY;
		if (!this.base || !this.key) throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required');
		this.h = {apikey: this.key, Authorization: `Bearer ${this.key}`};
	}
	async req(p, init = {}) {
		const r = await fetch(this.base + p, {...init, headers: {...this.h, ...(init.headers || {})}});
		if (!r.ok) throw new Error(`Supabase ${r.status}: ${(await r.text()).slice(0, 300)}`);
		return r;
	}
	async rows(table, filter = {}) {
		const q = Object.entries(filter).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}=eq.${encodeURIComponent(v)}`).join('&');
		return (await this.req(`/rest/v1/${table}?select=*${q ? '&' + q : ''}`)).json();
	}
	async update(table, match, values) {
		const q = Object.entries(match).map(([k, v]) => `${k}=eq.${encodeURIComponent(v)}`).join('&');
		await this.req(`/rest/v1/${table}?${q}`, {method: 'PATCH', body: JSON.stringify(values), headers: {'Content-Type': 'application/json', Prefer: 'return=minimal'}});
	}
	async bytes(p) { return Buffer.from(await (await this.req(`/storage/v1/object/${BUCKET}/${p}`)).arrayBuffer()); }
	async url(p, expiresIn = 3600) {
		const j = await (await this.req(`/storage/v1/object/sign/${BUCKET}/${p}`, {method: 'POST', body: JSON.stringify({expiresIn}), headers: {'Content-Type': 'application/json'}})).json();
		return this.base + '/storage/v1' + j.signedURL;
	}
}

export const makeStore = () => ((env.CBE_LIBRARY_BACKEND || 'supabase') === 'local' ? new LocalStore() : new SupabaseStore());
