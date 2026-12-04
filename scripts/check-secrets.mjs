#!/usr/bin/env node
// Depoya gizli anahtar girmesini ve istemciye gömülen ortam değişkenlerine gizli değer
// konmasını engeller. CI'de ve yerelde: `node scripts/check-secrets.mjs`
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const files = execFileSync(
  'git',
  ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
  {
    encoding: 'utf8',
  },
)
  .split('\0')
  .filter(Boolean)
  .filter(
    (f) => !/(^|\/)(pnpm-lock\.yaml|.*\.(png|jpe?g|webp|gif|ico|ttf|otf|woff2?|pdf))$/i.test(f),
  )
  .filter((f) => f !== 'scripts/check-secrets.mjs');

const RULES = [
  ['Supabase gizli anahtarı', /sb_secret_[A-Za-z0-9_-]{16,}/],
  ['Özel anahtar', /-----BEGIN (?:RSA |EC |OPENSSH |)PRIVATE KEY-----/],
  ['AWS erişim anahtarı', /\bAKIA[0-9A-Z]{16}\b/],
  ['Stripe canlı anahtarı', /\b[sr]k_live_[0-9a-zA-Z]{16,}/],
  ['Google API anahtarı', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['GitHub jetonu', /\bgh[pousr]_[A-Za-z0-9]{36,}\b/],
  // İstemciye gömülen değişkenler gizli değer taşıyamaz
  [
    'İstemciye gömülen gizli değişken',
    /\b(?:EXPO_PUBLIC|NEXT_PUBLIC)_[A-Z0-9_]*(?:SECRET|SERVICE_ROLE|PRIVATE)[A-Z0-9_]*\b/,
  ],
];

/** JWT'lerin içinde service_role taşıyanları bul (yerel Supabase demo anahtarı da dahil). */
function serviceRoleJwt(line) {
  for (const m of line.matchAll(
    /eyJ[A-Za-z0-9_-]{8,}\.(eyJ[A-Za-z0-9_-]{8,})\.[A-Za-z0-9_-]{8,}/g,
  )) {
    try {
      const payload = JSON.parse(Buffer.from(m[1], 'base64url').toString('utf8'));
      if (payload.role === 'service_role') return true;
    } catch {
      /* JWT değil */
    }
  }
  return false;
}

const findings = [];
for (const f of files) {
  let text;
  try {
    text = readFileSync(f, 'utf8');
  } catch {
    continue;
  }
  if (text.includes('\0')) continue;
  text.split('\n').forEach((line, i) => {
    for (const [name, re] of RULES) if (re.test(line)) findings.push(`${f}:${i + 1}  ${name}`);
    if (serviceRoleJwt(line)) findings.push(`${f}:${i + 1}  service_role JWT`);
  });
}

// Mobil uygulama ve panellerin kaynak kodu service role anahtarına hiç başvurmamalı
for (const f of files.filter((f) =>
  /^apps\/(mobile|admin|business)\/.*\.(ts|tsx|js|cjs|mjs)$/.test(f),
)) {
  const text = readFileSync(f, 'utf8');
  if (/SERVICE_ROLE|SUPABASE_SECRET_KEY/.test(text) && !/e2e\//.test(f))
    findings.push(`${f}  istemci kodu gizli anahtara başvuruyor`);
}

if (findings.length) {
  console.error('Gizli anahtar taraması başarısız:\n' + findings.map((x) => '  ' + x).join('\n'));
  process.exit(1);
}
console.log(`Gizli anahtar taraması temiz (${files.length} dosya).`);
