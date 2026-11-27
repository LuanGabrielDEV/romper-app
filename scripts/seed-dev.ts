// Semeia o projeto Supabase de DESENVOLVIMENTO (S1-06):
//   1. aplica supabase/seed.sql (conteúdo fictício, idempotente) numa transação;
//   2. envia os áudios fictícios ao bucket privado `audios` (seed/<trilha>-dia-NN.mp3);
//   3. cria as usuárias de teste (ana@teste.local e admin@teste.local) e promove a admin.
//
// Uso:
//   SEED_TEST_PASSWORD='…' node scripts/seed-dev.ts            # roda tudo
//   node scripts/seed-dev.ts --dry-run                          # só valida arquivos e alvo
// Token: SUPABASE_ACCESS_TOKEN, ou o Network secret de api.supabase.com do ambiente cloud.
// Segurança: só roda em projetos da lista DEV_PROJECT_REFS. A senha nunca fica no repositório.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DEV_PROJECT_REFS = ['sxktmakrfooipiccdadi'];
const TEST_USERS = [
  { email: 'ana@teste.local', displayName: 'Ana (teste)', admin: false },
  { email: 'admin@teste.local', displayName: 'Admin (teste)', admin: true },
] as const;
// Duração (s) → arquivo-base gerado com ffmpeg (ver supabase/seed.sql)
const AUDIO_BY_DURATION: Readonly<Record<number, string>> = {
  20: 'audio-ficticio-01.mp3',
  30: 'audio-ficticio-02.mp3',
  40: 'audio-ficticio-03.mp3',
};

const root = join(import.meta.dirname, '..');
const dryRun = process.argv.includes('--dry-run');
const ref = process.env.SUPABASE_PROJECT_REF ?? 'sxktmakrfooipiccdadi';
const managementToken = process.env.SUPABASE_ACCESS_TOKEN ?? 'via-network-secret';

function fail(message: string): never {
  console.error(`seed-dev: ${message}`);
  process.exit(1);
}

async function managementApi(path: string, init: RequestInit = {}): Promise<unknown> {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${managementToken}`);
  headers.set('Content-Type', 'application/json');
  const response = await fetch(`https://api.supabase.com/v1/projects/${ref}${path}`, {
    ...init,
    headers,
  });
  const body = await response.text();
  if (!response.ok)
    fail(`Management API ${path} → HTTP ${String(response.status)}: ${body.slice(0, 300)}`);
  return body ? (JSON.parse(body) as unknown) : null;
}

async function sql(query: string): Promise<unknown[]> {
  const rows = await managementApi('/database/query', {
    method: 'POST',
    body: JSON.stringify({ query }),
  });
  const list: unknown[] = Array.isArray(rows) ? rows : [];
  return list;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

async function secretKey(): Promise<string> {
  const keys = await managementApi('/api-keys?reveal=true');
  if (!Array.isArray(keys)) fail('resposta inesperada de /api-keys');
  const pick = (predicate: (k: Record<string, unknown>) => boolean) =>
    keys.filter(isRecord).find(predicate)?.api_key;
  const key = pick((k) => k.type === 'secret') ?? pick((k) => k.name === 'service_role');
  if (typeof key !== 'string' || key.length < 20) fail('chave secreta não encontrada');
  return key;
}

// ----------------------------------------------------------------------------- validação
if (!DEV_PROJECT_REFS.includes(ref)) {
  fail(`projeto "${ref}" não está na lista de desenvolvimento. Seed nunca roda em produção.`);
}
const seedSql = readFileSync(join(root, 'supabase/seed.sql'), 'utf8');
for (const file of Object.values(AUDIO_BY_DURATION)) {
  if (!existsSync(join(root, 'supabase/seed-assets', file))) fail(`áudio ausente: ${file}`);
}
const password = process.env.SEED_TEST_PASSWORD ?? '';
if (!dryRun && password.length < 12) {
  fail('defina SEED_TEST_PASSWORD (mínimo 12 caracteres) para as usuárias de teste.');
}
if (dryRun) {
  console.warn(
    `seed-dev (dry-run): alvo ${ref}; seed.sql e ${String(Object.keys(AUDIO_BY_DURATION).length)} áudios encontrados. Nada foi enviado.`,
  );
  process.exit(0);
}

// ----------------------------------------------------------------------------- 1. conteúdo
await sql(`begin;\n${seedSql}\ncommit;`);
console.warn('1/3 seed.sql aplicado');

// ----------------------------------------------------------------------------- 2. áudios
const key = await secretKey();
const base = `https://${ref}.supabase.co`;
const audios = await sql(
  "select audio_path, audio_duration_seconds from public.day_contents where audio_path like 'seed/%' order by 1",
);
let uploaded = 0;
for (const row of audios) {
  if (!isRecord(row)) continue;
  const path = row.audio_path;
  const duration = row.audio_duration_seconds;
  if (typeof path !== 'string' || typeof duration !== 'number') continue;
  const file = AUDIO_BY_DURATION[duration];
  if (!file) fail(`sem arquivo-base para ${String(duration)} s (${path})`);
  const response = await fetch(`${base}/storage/v1/object/audios/${path}`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'audio/mpeg',
      'x-upsert': 'true',
    },
    body: readFileSync(join(root, 'supabase/seed-assets', file)),
  });
  if (!response.ok)
    fail(
      `upload ${path} → HTTP ${String(response.status)}: ${(await response.text()).slice(0, 200)}`,
    );
  uploaded += 1;
}
console.warn(`2/3 ${String(uploaded)} áudios enviados ao bucket audios`);

// ----------------------------------------------------------------------------- 3. usuárias
const versions = await sql(
  'select current_terms_version, current_privacy_version from public.app_settings',
);
const settings = versions[0];
const termsVersion = isRecord(settings) ? String(settings.current_terms_version) : 'pendente';
const privacyVersion = isRecord(settings) ? String(settings.current_privacy_version) : 'pendente';

for (const user of TEST_USERS) {
  const response = await fetch(`${base}/auth/v1/admin/users`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: user.email,
      password,
      email_confirm: true,
      user_metadata: {
        display_name: user.displayName,
        terms_version: termsVersion,
        privacy_version: privacyVersion,
      },
    }),
  });
  const body = await response.text();
  const alreadyExists = response.status === 422 && /already|registered|exists/i.test(body);
  if (!response.ok && !alreadyExists)
    fail(`criar ${user.email} → HTTP ${String(response.status)}: ${body.slice(0, 200)}`);
  if (user.admin) {
    await sql(
      `insert into public.user_roles (user_id, role)
       select id, 'admin' from auth.users where email = '${user.email}'
       on conflict do nothing`,
    );
  }
}
console.warn(
  `3/3 usuárias de teste prontas: ${TEST_USERS.map((u) => u.email).join(', ')} (admin: admin@teste.local)`,
);
