import { createClient } from "@supabase/supabase-js";
import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, doc, getDoc } from "firebase/firestore";
import fs from "fs";
import path from "path";

const NEW_URL = "https://ynbnshwexitzzyowboex.supabase.co";
const NEW_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InluYm5zaHdleGl0enp5b3dib2V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI0MzQ3MTEsImV4cCI6MjEwODAxMDcxMX0.fFz35uYOQrp5RejzInR6gmnt-pdhyW6GAIjaedhGvQM";

const newClient = createClient(NEW_URL, NEW_KEY);

const firebaseConfig = JSON.parse(fs.readFileSync("./firebase-applet-config.json", "utf8"));
const fbApp = initializeApp(firebaseConfig);
const db = getFirestore(fbApp, firebaseConfig.firestoreDatabaseId);

const OUT_DIR = path.join("public", "sql");
fs.mkdirSync(OUT_DIR, { recursive: true });

function esc(val) {
  if (val === null || val === undefined) return "NULL";
  if (typeof val === "boolean") return val ? "TRUE" : "FALSE";
  if (typeof val === "number") return Number.isFinite(val) ? String(val) : "NULL";
  if (typeof val === "object") {
    const str = JSON.stringify(val).replace(/\u0000/g, "").replace(/'/g, "''");
    return `'${str}'::jsonb`;
  }
  const clean = String(val).replace(/\u0000/g, "").replace(/'/g, "''");
  return `'${clean}'`;
}

function escText(val) {
  if (val === null || val === undefined || val === "") return "NULL";
  if (typeof val === "object") {
    return escText(JSON.stringify(val));
  }
  const clean = String(val).replace(/\u0000/g, "").replace(/'/g, "''");
  return `'${clean}'`;
}

function escTextNotNull(val, fallback = "") {
  if (val === null || val === undefined) return `'${String(fallback).replace(/'/g, "''")}'`;
  if (typeof val === "object") return escTextNotNull(JSON.stringify(val), fallback);
  const clean = String(val).replace(/\u0000/g, "").replace(/'/g, "''");
  return `'${clean}'`;
}

function escBool(val) {
  if (val === null || val === undefined) return "FALSE";
  if (typeof val === "boolean") return val ? "TRUE" : "FALSE";
  const s = String(val).toLowerCase().trim();
  return (s === "true" || s === "1" || s === "sim") ? "TRUE" : "FALSE";
}

function escNum(val) {
  if (val === null || val === undefined || val === "") return "NULL";
  const n = Number(val);
  return Number.isFinite(n) ? String(n) : "NULL";
}

function escNumOrZero(val) {
  if (val === null || val === undefined || val === "") return "0";
  const n = Number(val);
  return Number.isFinite(n) ? String(n) : "0";
}

function escTs(val) {
  if (val === null || val === undefined || val === "") return "NULL";
  if (typeof val === "object") {
    if (typeof val.toDate === "function") return escText(val.toDate().toISOString());
    if (typeof val.seconds === "number") return escText(new Date(val.seconds * 1000).toISOString());
  }
  return escText(String(val));
}

function escTsOrNow(val) {
  const res = escTs(val);
  return res === "NULL" ? "NOW()" : res;
}

function safeJsonStr(obj) {
  if (typeof obj === "string") return obj;
  try {
    return JSON.stringify(obj);
  } catch {
    return null;
  }
}

function writeChunkedSql(baseName, headerSql, statements, maxBytes = 320 * 1024) {
  if (statements.length === 0) {
    const file = path.join(OUT_DIR, `${baseName}.sql`);
    fs.writeFileSync(file, headerSql + "\n-- Nenhum registro encontrado.\n");
    return [file];
  }

  const files = [];
  let partIdx = 1;
  let current = headerSql + "\n";

  for (const stmt of statements) {
    if (Buffer.byteLength(current + stmt + "\n", "utf8") > maxBytes && current !== headerSql + "\n") {
      const file = path.join(OUT_DIR, `${baseName}_parte${partIdx}.sql`);
      fs.writeFileSync(file, current);
      files.push(file);
      partIdx++;
      current = `-- ${baseName} (Parte ${partIdx})\n\n${stmt}\n`;
    } else {
      current += stmt + "\n";
    }
  }

  const finalName = partIdx === 1 ? `${baseName}.sql` : `${baseName}_parte${partIdx}.sql`;
  const finalFile = path.join(OUT_DIR, finalName);
  fs.writeFileSync(finalFile, current);
  files.push(finalFile);
  return files;
}

async function fetchSupaAll(table) {
  try {
    const { data, error } = await newClient.from(table).select("*");
    if (error) {
      console.warn(`Supa ${table} warn:`, error.message);
      return [];
    }
    return data || [];
  } catch (e) {
    console.warn(`Supa ${table} err:`, e.message);
    return [];
  }
}

async function fetchFbAll(col) {
  try {
    const snap = await getDocs(collection(db, col));
    return snap.docs.map(d => ({ _fbId: d.id, ...d.data() }));
  } catch (e) {
    console.warn(`FB ${col} err:`, e.message);
    return [];
  }
}

async function generate() {
  console.log("Fetching all data from Supabase + Firebase Firestore...");

  // =========================================================================
  // 1. BLOQUEIOS (app_settings / blocked_configs)
  // =========================================================================
  const supaSettings = await fetchSupaAll("app_settings");
  const fbBlockedSnap = await getDoc(doc(db, "app_settings", "blocked_configs"));
  const fbBlocked = fbBlockedSnap.exists() ? fbBlockedSnap.data() : null;
  const supaBlocked = supaSettings.find(s => s.id === "blocked_configs");

  const fbTs = Number(fbBlocked?.value?._updatedAt || 0);
  const supaTs = Number(supaBlocked?.value?._updatedAt || 0);
  const activeBlockedValue = (fbBlocked?.value && fbTs >= supaTs)
    ? fbBlocked.value
    : (supaBlocked?.value || fbBlocked?.value || {});
  const activeUpdatedAt = fbBlocked?.updatedAt || supaBlocked?.updated_at || new Date().toISOString();

  const ddlBloqueios = `-- ======================================================================
-- 1. BLOQUEIOS E CONFIGURAÇÕES GLOBAIS (app_settings)
-- Inclui: Loja Aberta/Fechada, Fechamento 19h30, Datas, Horários (00h-23h),
-- Restrições de Encomendas Comuns e TODOS os Bloqueios de Pedidos de Natal
-- ======================================================================

CREATE TABLE IF NOT EXISTS public.app_settings (
  id TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.app_settings ADD COLUMN IF NOT EXISTS value JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.app_settings ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_settings TO anon, authenticated;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow full access on app_settings" ON public.app_settings;
CREATE POLICY "Allow full access on app_settings"
  ON public.app_settings FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Realtime para atualização instantânea de bloqueios no site
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'app_settings'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.app_settings;
  END IF;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- View auxiliar para consultar os bloqueios em formato tabular no SQL Editor
CREATE OR REPLACE VIEW public.vw_bloqueios_ativos AS
SELECT
  id,
  updated_at,
  COALESCE((value->>'isStoreClosed')::boolean, false) AS loja_fechada_encomendas,
  COALESCE((value->>'closeAfter19')::boolean, false) AS fechar_apos_19h30,
  COALESCE((value->>'natalBlocked')::boolean, false) AS cardapio_natal_bloqueado,
  COALESCE((value->>'boloGuirlandaBlocked')::boolean, false) AS natal_bolo_guirlanda_bloqueado,
  COALESCE((value->>'rabanadaBlocked')::boolean, false) AS natal_rabanada_bloqueada,
  value->'dates' AS datas_bloqueadas,
  value->'hours' AS horarios_encomendas_bloqueados,
  value->'natalHours' AS horarios_natal_bloqueados,
  value->'sizes' AS tortas_tamanhos_bloqueados,
  value->'models' AS tortas_modelos_bloqueados,
  value->'massas' AS tortas_massas_bloqueadas,
  value->'recheiosTradicionais' AS tortas_recheios_tradicionais_bloqueados,
  value->'recheiosEspeciais' AS tortas_recheios_especiais_bloqueados,
  value->'adicionaisTorta' AS tortas_adicionais_bloqueados,
  value->'empadaoFormas' AS empadao_formas_bloqueadas,
  value->'empadaoRecheios' AS empadao_recheios_bloqueados,
  value->'empadaoAdicionais' AS empadao_adicionais_bloqueados,
  value->'boxTamanhos' AS box_tamanhos_bloqueados,
  value->'boxSabores' AS box_sabores_bloqueados,
  value->'miniSalgadoQtds' AS mini_salgados_qtds_bloqueadas,
  value->'miniSalgadoSabores' AS mini_salgados_sabores_bloqueados,
  value->'miniBoloTipos' AS mini_bolo_tipos_bloqueados,
  value->'miniBoloMassas' AS mini_bolo_massas_bloqueadas,
  value->'miniBoloSabores' AS mini_bolo_sabores_bloqueados,
  value->'tortaSalgadaSabores' AS torta_salgada_sabores_bloqueados,
  value->'tortaKremosaSabores' AS natal_torta_kremosa_sabores_bloqueados,
  value->'tortaKremosaAdicionais' AS natal_torta_kremosa_adicionais_bloqueados,
  value->'tortaNatalModelos' AS natal_tortas_modelos_bloqueados,
  value->'tortaNatalPesos' AS natal_tortas_pesos_bloqueados,
  value->'tortaNatalMassas' AS natal_tortas_massas_bloqueados,
  value->'tortaNatalRecheiosTradicionais' AS natal_tortas_recheios_tradicionais_bloqueados,
  value->'tortaNatalRecheiosEspeciais' AS natal_tortas_recheios_especiais_bloqueados,
  value->'natalEmpadaoFormas' AS natal_empadao_formas_bloqueadas,
  value->'natalEmpadaoRecheios' AS natal_empadao_recheios_bloqueados,
  value->'natalEmpadaoAdicionais' AS natal_empadao_adicionais_bloqueados,
  value->'natalBoxTamanhos' AS natal_box_tamanhos_bloqueados,
  value->'natalBoxSabores' AS natal_box_sabores_bloqueados
FROM public.app_settings
WHERE id = 'blocked_configs';

INSERT INTO public.app_settings (id, value, updated_at)
VALUES ('blocked_configs', ${esc(activeBlockedValue)}, ${escTsOrNow(activeUpdatedAt)})
ON CONFLICT (id) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = EXCLUDED.updated_at;
`;
  fs.writeFileSync(path.join(OUT_DIR, "01_bloqueios.sql"), ddlBloqueios);

  // =========================================================================
  // 2. ADMINISTRAÇÃO (gestor_users, app_users, modification_logs)
  // =========================================================================
  const fbGestores = await fetchFbAll("gestor_users");
  const supaUsers = await fetchSupaAll("app_users");
  const fbUsers = await fetchFbAll("app_users");
  const supaLogs = await fetchSupaAll("modification_logs");
  const fbLogs = await fetchFbAll("modification_logs");

  // Merge app_users deduplicating by email and id
  const usersByEmail = new Map();
  const usedUserIds = new Set();
  for (const u of [...fbUsers, ...supaUsers]) {
    const email = String(u.email || "").trim().toLowerCase();
    if (!email) continue;
    const prev = usersByEmail.get(email) || {};
    usersByEmail.set(email, { ...prev, ...u, email });
  }
  const userStmts = [];
  let userSeq = 1;
  for (const u of usersByEmail.values()) {
    let uid = String(u.id || u._fbId || `usr_${userSeq++}`);
    if (usedUserIds.has(uid)) uid = `${uid}_${userSeq++}`;
    usedUserIds.add(uid);
    userStmts.push(
      `INSERT INTO public.app_users (id, email, password, nome, telefone, data_nascimento, role, created_at) VALUES (${escText(uid)}, ${escText(u.email)}, ${escTextNotNull(u.password, "123456")}, ${escText(u.nome)}, ${escText(u.telefone)}, ${escText(u.data_nascimento)}, ${escTextNotNull(u.role, "user")}, ${escTsOrNow(u.created_at)}) ON CONFLICT (email) DO UPDATE SET nome = COALESCE(EXCLUDED.nome, public.app_users.nome), telefone = COALESCE(EXCLUDED.telefone, public.app_users.telefone), data_nascimento = COALESCE(EXCLUDED.data_nascimento, public.app_users.data_nascimento), role = COALESCE(EXCLUDED.role, public.app_users.role);`
    );
  }

  const gestorByEmail = new Map();
  fbGestores.forEach((g, idx) => {
    const email = String(g.email || "").trim().toLowerCase();
    if (!email) return;
    gestorByEmail.set(email, { ...g, email, _idx: idx });
  });
  const gestorStmts = Array.from(gestorByEmail.values()).map((g) => {
    const gid = String(g.id || g._fbId || `gestor_${g._idx + 1}`);
    return `INSERT INTO public.gestor_users (id, email, password, role, created_at) VALUES (${escText(gid)}, ${escText(g.email)}, ${escTextNotNull(g.password, "123456")}, ${escTextNotNull(g.role, "gestor")}, ${escTsOrNow(g.created_at)}) ON CONFLICT (email) DO UPDATE SET password = EXCLUDED.password, role = EXCLUDED.role;`;
  });

  const logsMap = new Map();
  for (const l of [...fbLogs, ...supaLogs]) {
    const key = String(l.id || l._fbId || `${l.timestamp}_${l.action}`);
    logsMap.set(key, l);
  }
  const logStmts = [];
  let logSeq = 1;
  for (const l of logsMap.values()) {
    const lid = String(l.id || l._fbId || `log_${logSeq++}`);
    logStmts.push(
      `INSERT INTO public.modification_logs (id, author, action, details, category, timestamp, formatted_time) VALUES (${escText(lid)}, ${escText(l.author)}, ${escTextNotNull(l.action, "Ação registrada")}, ${escText(l.details)}, ${escTextNotNull(l.category, "Geral")}, ${escTsOrNow(l.timestamp)}, ${escText(l.formatted_time)}) ON CONFLICT (id) DO UPDATE SET author = EXCLUDED.author, action = EXCLUDED.action, details = EXCLUDED.details, category = EXCLUDED.category, timestamp = EXCLUDED.timestamp, formatted_time = EXCLUDED.formatted_time;`
    );
  }

  const ddlAdmin = `-- ======================================================================
-- 2. ADMINISTRAÇÃO (gestor_users, app_users, modification_logs)
-- ======================================================================

CREATE TABLE IF NOT EXISTS public.gestor_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT DEFAULT 'gestor',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.app_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL DEFAULT '123456',
  nome TEXT,
  telefone TEXT,
  data_nascimento TEXT,
  role TEXT DEFAULT 'user',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS nome TEXT;
ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS telefone TEXT;
ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS data_nascimento TEXT;
ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'user';
ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

CREATE TABLE IF NOT EXISTS public.modification_logs (
  id TEXT PRIMARY KEY,
  author TEXT,
  action TEXT NOT NULL,
  details TEXT,
  category TEXT DEFAULT 'Geral',
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  formatted_time TEXT
);

ALTER TABLE public.modification_logs ADD COLUMN IF NOT EXISTS author TEXT;
ALTER TABLE public.modification_logs ADD COLUMN IF NOT EXISTS details TEXT;
ALTER TABLE public.modification_logs ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'Geral';
ALTER TABLE public.modification_logs ADD COLUMN IF NOT EXISTS timestamp TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.modification_logs ADD COLUMN IF NOT EXISTS formatted_time TEXT;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.gestor_users, public.app_users, public.modification_logs TO anon, authenticated;

ALTER TABLE public.gestor_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modification_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow full access on gestor_users" ON public.gestor_users;
CREATE POLICY "Allow full access on gestor_users" ON public.gestor_users FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow full access on app_users" ON public.app_users;
CREATE POLICY "Allow full access on app_users" ON public.app_users FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow full access on modification_logs" ON public.modification_logs;
CREATE POLICY "Allow full access on modification_logs" ON public.modification_logs FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
`;

  const adminFiles = writeChunkedSql("02_administracao", ddlAdmin, [...gestorStmts, ...userStmts, ...logStmts]);

  // =========================================================================
  // 3 & 4. ENCOMENDAS + PEDIDOS DE NATAL (orders)
  // =========================================================================
  const supaOrders = await fetchSupaAll("orders");
  const fbOrders = await fetchFbAll("orders");

  function normalizeOrderRow(raw) {
    let itemsObj = {};
    if (typeof raw.items === "string") {
      try { itemsObj = JSON.parse(raw.items); } catch {}
    } else if (raw.items && typeof raw.items === "object") {
      itemsObj = raw.items;
    }

    const proto = String(raw.protocol || raw.protocolo || itemsObj.protocol || itemsObj.protocolo || "").trim();
    const id = String(raw.id || raw._fbId || itemsObj.id || (proto ? `ord_${proto}` : "")).trim();
    const clientname = String(raw.clientname || raw.clientName || raw.client_name || itemsObj.clientName || "Cliente").trim();
    const clientphone = String(raw.clientphone || raw.clientPhone || raw.client_phone || raw.phone || itemsObj.clientPhone || "").trim();
    const deliverytype = String(raw.deliverytype || raw.deliveryType || itemsObj.deliveryType || "retirada").trim();
    const deliverydate = String(raw.deliverydate || raw.deliveryDate || raw.pickupDate || raw.pickup_date || itemsObj.pickupDate || itemsObj.deliveryDate || "").trim();
    const deliverytime = String(raw.deliverytime || raw.deliveryTime || raw.pickupTime || raw.pickup_time || itemsObj.pickupTime || itemsObj.deliveryTime || "").trim();
    const totalvalue = Number(raw.totalvalue ?? raw.totalValue ?? raw.total_value ?? itemsObj.totalValue ?? 0);
    const status = String(raw.status || itemsObj.status || "Pendente").trim();
    const receipt_url = raw.receipt_url || itemsObj.receipt_url || null;
    const comprovante = raw.comprovante || itemsObj.comprovante || receipt_url || null;
    const created_at = raw.created_at || raw.createdAt || raw.timestamp || itemsObj.createdAt || new Date().toISOString();

    const itemsPayload = typeof raw.items === "string"
      ? raw.items
      : safeJsonStr({ ...raw, _fbId: undefined });

    const isNatal = Boolean(
      raw.isNatalOrder || raw.is_natal_order ||
      itemsObj.isNatalOrder ||
      proto.toUpperCase().startsWith("NTL-") ||
      raw.hasBoloGuirlanda || raw.hasTortaKremosa || raw.hasTortaNatal || raw.hasRabanada || raw.hasNatalBox ||
      itemsObj.hasBoloGuirlanda || itemsObj.hasTortaKremosa || itemsObj.hasTortaNatal || itemsObj.hasRabanada || itemsObj.hasNatalBox
    );

    return {
      raw,
      itemsObj,
      id,
      protocol: proto || id,
      clientname,
      clientphone,
      deliverytype,
      deliverydate,
      deliverytime,
      totalvalue,
      status,
      receipt_url,
      comprovante,
      items: itemsPayload,
      created_at,
      isNatal,
      has_torta: raw.has_torta ?? raw.hasTorta ?? itemsObj.hasTorta ?? false,
      torta_tamanho: raw.torta_tamanho ?? raw.tortaTamanho ?? itemsObj.tortaTamanho ?? null,
      torta_massa: raw.torta_massa ?? raw.tortaMassa ?? itemsObj.tortaMassa ?? null,
      torta_recheios_tradicionais: safeJsonStr(raw.torta_recheios_tradicionais ?? raw.tortaRecheiosTradicionais ?? itemsObj.tortaRecheiosTradicionais ?? null),
      torta_recheio_especial: raw.torta_recheio_especial ?? raw.tortaRecheioEspecial ?? itemsObj.tortaRecheioEspecial ?? null,
      torta_modelo: raw.torta_modelo ?? raw.tortaModelo ?? itemsObj.tortaModelo ?? null,
      has_morango_adicional: raw.has_morango_adicional ?? raw.hasMorangoAdicional ?? itemsObj.hasMorangoAdicional ?? false,
      morango_tamanho: raw.morango_tamanho ?? raw.morangoTamanho ?? itemsObj.morangoTamanho ?? null,
      has_empadao: raw.has_empadao ?? raw.hasEmpadao ?? itemsObj.hasEmpadao ?? false,
      empadao_forma: raw.empadao_forma ?? raw.empadaoForma ?? itemsObj.empadaoForma ?? null,
      empadao_recheio: raw.empadao_recheio ?? raw.empadaoRecheio ?? itemsObj.empadaoRecheio ?? null,
      empadao_adicionais: safeJsonStr(raw.empadao_adicionais ?? raw.empadaoAdicionais ?? itemsObj.empadaoAdicionais ?? null),
      has_box: raw.has_box ?? raw.hasBox ?? itemsObj.hasBox ?? false,
      box_tam: raw.box_tam ?? raw.boxTam ?? itemsObj.boxTam ?? null,
      box_sabor: raw.box_sabor ?? raw.boxSabor ?? itemsObj.boxSabor ?? null,
      has_mini_salgados: raw.has_mini_salgados ?? raw.hasMiniSalgados ?? itemsObj.hasMiniSalgados ?? false,
      mini_salgado_qtd: raw.mini_salgado_qtd ?? raw.miniSalgadoQtd ?? itemsObj.miniSalgadoQtd ?? null,
      mini_salgado_sabores: safeJsonStr(raw.mini_salgado_sabores ?? raw.miniSalgadoSabores ?? itemsObj.miniSalgadoSabores ?? null),
      has_mini_bolo: raw.has_mini_bolo ?? raw.hasMiniBolo ?? itemsObj.hasMiniBolo ?? false,
      mini_bolo_tipo: raw.mini_bolo_tipo ?? raw.miniBoloTipo ?? itemsObj.miniBoloTipo ?? null,
      mini_bolo_massa: raw.mini_bolo_massa ?? raw.miniBoloMassa ?? itemsObj.miniBoloMassa ?? null,
      mini_bolo_sabores: safeJsonStr(raw.mini_bolo_sabores ?? raw.miniBoloSabores ?? itemsObj.miniBoloSabores ?? null),
      has_torta_salgada: raw.has_torta_salgada ?? raw.hasTortaSalgada ?? itemsObj.hasTortaSalgada ?? false,
      torta_salgada_tamanho: raw.torta_salgada_tamanho ?? raw.tortaSalgadaTamanho ?? itemsObj.tortaSalgadaTamanho ?? null,
      torta_salgada_sabor: raw.torta_salgada_sabor ?? raw.tortaSalgadaSabor ?? itemsObj.tortaSalgadaSabor ?? null,
      has_dia_dos_pais_torta: raw.has_dia_dos_pais_torta ?? raw.hasDiaDosPaisTorta ?? itemsObj.hasDiaDosPaisTorta ?? false,
      dia_dos_pais_torta_tamanho: raw.dia_dos_pais_torta_tamanho ?? raw.diaDosPaisTortaTamanho ?? itemsObj.diaDosPaisTortaTamanho ?? null,
      dia_dos_pais_torta_modelo: raw.dia_dos_pais_torta_modelo ?? raw.diaDosPaisTortaModelo ?? itemsObj.diaDosPaisTortaModelo ?? null,
      dia_dos_pais_torta_massa: raw.dia_dos_pais_torta_massa ?? raw.diaDosPaisTortaMassa ?? itemsObj.diaDosPaisTortaMassa ?? null,
      dia_dos_pais_torta_recheios: safeJsonStr(raw.dia_dos_pais_torta_recheios ?? raw.diaDosPaisTortaRecheios ?? itemsObj.diaDosPaisTortaRecheios ?? null),
      has_dia_dos_pais_coracao_trufado: raw.has_dia_dos_pais_coracao_trufado ?? raw.hasDiaDosPaisCoracaoTrufado ?? itemsObj.hasDiaDosPaisCoracaoTrufado ?? false,
      has_dia_dos_pais_torta_na_taca: raw.has_dia_dos_pais_torta_na_taca ?? raw.hasDiaDosPaisTortaNaTaca ?? itemsObj.hasDiaDosPaisTortaNaTaca ?? false,
      has_dia_dos_pais_box: raw.has_dia_dos_pais_box ?? raw.hasDiaDosPaisBox ?? itemsObj.hasDiaDosPaisBox ?? false,
      dia_dos_pais_box_sabor: raw.dia_dos_pais_box_sabor ?? raw.diaDosPaisBoxSabor ?? itemsObj.diaDosPaisBoxSabor ?? null,
      has_torta_doce: raw.has_torta_doce ?? raw.hasTortaDoce ?? itemsObj.hasTortaDoce ?? false,
      torta_doce_modelo: raw.torta_doce_modelo ?? raw.tortaDoceModelo ?? itemsObj.tortaDoceModelo ?? null,
      torta_doce_tamanho: raw.torta_doce_tamanho ?? raw.tortaDoceTamanho ?? itemsObj.tortaDoceTamanho ?? null,
      torta_doce_massa: raw.torta_doce_massa ?? raw.tortaDoceMassa ?? itemsObj.tortaDoceMassa ?? null,
      torta_doce_recheio: raw.torta_doce_recheio ?? raw.tortaDoceRecheio ?? itemsObj.tortaDoceRecheio ?? null,
      original_file_name: raw.original_file_name ?? itemsObj.original_file_name ?? null,
      stored_file_name: raw.stored_file_name ?? itemsObj.stored_file_name ?? null,
      original_size: raw.original_size ?? itemsObj.original_size ?? null,
      compressed_size: raw.compressed_size ?? itemsObj.compressed_size ?? null,
      compression_percentage: raw.compression_percentage ?? itemsObj.compression_percentage ?? null,
      mime_type: raw.mime_type ?? itemsObj.mime_type ?? null,
      bucket_name: raw.bucket_name ?? itemsObj.bucket_name ?? "comprovantes",
      storage_path: raw.storage_path ?? itemsObj.storage_path ?? null,
      archived: raw.archived ?? false,
      archived_at: raw.archived_at ?? null,
      archive_export_id: raw.archive_export_id ?? null,
      storage_deleted: raw.storage_deleted ?? false,
      storage_deleted_at: raw.storage_deleted_at ?? null,
      deletion_error: raw.deletion_error ?? null,
      original_storage_path: raw.original_storage_path ?? null,
      original_bucket_name: raw.original_bucket_name ?? null,
      // Natal explicit columns
      has_bolo_guirlanda: raw.has_bolo_guirlanda ?? raw.hasBoloGuirlanda ?? itemsObj.hasBoloGuirlanda ?? false,
      bolo_guirlanda_qtd: raw.bolo_guirlanda_qtd ?? raw.boloGuirlandaQtd ?? itemsObj.boloGuirlandaQtd ?? 0,
      has_torta_kremosa: raw.has_torta_kremosa ?? raw.hasTortaKremosa ?? itemsObj.hasTortaKremosa ?? false,
      torta_kremosa_sabor: raw.torta_kremosa_sabor ?? raw.tortaKremosaSabor ?? itemsObj.tortaKremosaSabor ?? null,
      torta_kremosa_adicionais: safeJsonStr(raw.torta_kremosa_adicionais ?? raw.tortaKremosaAdicionais ?? itemsObj.tortaKremosaAdicionais ?? null),
      has_torta_natal: raw.has_torta_natal ?? raw.hasTortaNatal ?? itemsObj.hasTortaNatal ?? false,
      torta_natal_modelo: raw.torta_natal_modelo ?? raw.tortaNatalModelo ?? itemsObj.tortaNatalModelo ?? null,
      torta_natal_peso: raw.torta_natal_peso ?? raw.tortaNatalPeso ?? itemsObj.tortaNatalPeso ?? null,
      torta_natal_massa: raw.torta_natal_massa ?? raw.tortaNatalMassa ?? itemsObj.tortaNatalMassa ?? null,
      torta_natal_recheios_tradicionais: safeJsonStr(raw.torta_natal_recheios_tradicionais ?? raw.tortaNatalRecheiosTradicionais ?? itemsObj.tortaNatalRecheiosTradicionais ?? null),
      torta_natal_recheio_especial: raw.torta_natal_recheio_especial ?? raw.tortaNatalRecheioEspecial ?? itemsObj.tortaNatalRecheioEspecial ?? null,
      has_rabanada: raw.has_rabanada ?? raw.hasRabanada ?? itemsObj.hasRabanada ?? false,
      rabanada_qtd: raw.rabanada_qtd ?? raw.rabanadaQtd ?? itemsObj.rabanadaQtd ?? 0,
      has_natal_box: raw.has_natal_box ?? raw.hasNatalBox ?? itemsObj.hasNatalBox ?? false,
      natal_box_tamanho: raw.natal_box_tamanho ?? raw.natalBoxTamanho ?? itemsObj.natalBoxTamanho ?? null,
      natal_box_sabor: raw.natal_box_sabor ?? raw.natalBoxSabor ?? itemsObj.natalBoxSabor ?? null
    };
  }

  const mergedOrdersByProto = new Map();
  // Firebase first, then Primary Supabase overrides
  for (const r of [...fbOrders, ...supaOrders]) {
    const n = normalizeOrderRow(r);
    const key = (n.protocol || n.id).toUpperCase();
    if (!key) continue;
    mergedOrdersByProto.set(key, n);
  }

  const usedOrderIds = new Set();
  const orderCols = [
    "id","protocol","clientname","clientphone","deliverytype","deliverydate","deliverytime","totalvalue","status",
    "receipt_url","comprovante","items","created_at",
    "has_torta","torta_tamanho","torta_massa","torta_recheios_tradicionais","torta_recheio_especial","torta_modelo",
    "has_morango_adicional","morango_tamanho","has_empadao","empadao_forma","empadao_recheio","empadao_adicionais",
    "has_box","box_tam","box_sabor","has_mini_salgados","mini_salgado_qtd","mini_salgado_sabores",
    "has_mini_bolo","mini_bolo_tipo","mini_bolo_massa","mini_bolo_sabores","has_torta_salgada","torta_salgada_tamanho","torta_salgada_sabor",
    "has_dia_dos_pais_torta","dia_dos_pais_torta_tamanho","dia_dos_pais_torta_modelo","dia_dos_pais_torta_massa","dia_dos_pais_torta_recheios",
    "has_dia_dos_pais_coracao_trufado","has_dia_dos_pais_torta_na_taca","has_dia_dos_pais_box","dia_dos_pais_box_sabor",
    "has_torta_doce","torta_doce_modelo","torta_doce_tamanho","torta_doce_massa","torta_doce_recheio",
    "original_file_name","stored_file_name","original_size","compressed_size","compression_percentage","mime_type","bucket_name","storage_path",
    "archived","archived_at","archive_export_id","storage_deleted","storage_deleted_at","deletion_error","original_storage_path","original_bucket_name",
    "is_natal_order","has_bolo_guirlanda","bolo_guirlanda_qtd","has_torta_kremosa","torta_kremosa_sabor","torta_kremosa_adicionais",
    "has_torta_natal","torta_natal_modelo","torta_natal_peso","torta_natal_massa","torta_natal_recheios_tradicionais","torta_natal_recheio_especial",
    "has_rabanada","rabanada_qtd","has_natal_box","natal_box_tamanho","natal_box_sabor"
  ];

  function appendConcatUpdates(colName, rawVal, protoSql) {
    if (rawVal === null || rawVal === undefined) return [];
    const str = String(rawVal);
    if (!str) return [];
    const stmts = [];
    const CHUNK = 160000;
    for (let pos = 0; pos < str.length; pos += CHUNK) {
      const piece = str.slice(pos, pos + CHUNK);
      const expr = pos === 0
        ? escTextNotNull(piece, "")
        : `COALESCE(${colName}, '') || ${escTextNotNull(piece, "")}`;
      stmts.push(`UPDATE public.orders SET ${colName} = ${expr} WHERE protocol = ${protoSql};`);
    }
    return stmts;
  }

  function buildOrderStmts(o, idx) {
    let oid = o.id || `ord_${o.protocol || idx}`;
    if (usedOrderIds.has(oid)) oid = `${oid}_${idx}`;
    usedOrderIds.add(oid);

    const makeVals = (receiptUrlVal, comprovanteVal, itemsVal) => [
      escText(oid), escText(o.protocol), escText(o.clientname), escText(o.clientphone), escText(o.deliverytype),
      escText(o.deliverydate), escText(o.deliverytime), escNumOrZero(o.totalvalue), escText(o.status),
      escText(receiptUrlVal), escText(comprovanteVal), escText(itemsVal), escTsOrNow(o.created_at),
      escBool(o.has_torta), escText(o.torta_tamanho), escText(o.torta_massa), escText(o.torta_recheios_tradicionais), escText(o.torta_recheio_especial), escText(o.torta_modelo),
      escBool(o.has_morango_adicional), escText(o.morango_tamanho), escBool(o.has_empadao), escText(o.empadao_forma), escText(o.empadao_recheio), escText(o.empadao_adicionais),
      escBool(o.has_box), escText(o.box_tam), escText(o.box_sabor), escBool(o.has_mini_salgados), escText(o.mini_salgado_qtd), escText(o.mini_salgado_sabores),
      escBool(o.has_mini_bolo), escText(o.mini_bolo_tipo), escText(o.mini_bolo_massa), escText(o.mini_bolo_sabores), escBool(o.has_torta_salgada), escText(o.torta_salgada_tamanho), escText(o.torta_salgada_sabor),
      escBool(o.has_dia_dos_pais_torta), escText(o.dia_dos_pais_torta_tamanho), escText(o.dia_dos_pais_torta_modelo), escText(o.dia_dos_pais_torta_massa), escText(o.dia_dos_pais_torta_recheios),
      escBool(o.has_dia_dos_pais_coracao_trufado), escBool(o.has_dia_dos_pais_torta_na_taca), escBool(o.has_dia_dos_pais_box), escText(o.dia_dos_pais_box_sabor),
      escBool(o.has_torta_doce), escText(o.torta_doce_modelo), escText(o.torta_doce_tamanho), escText(o.torta_doce_massa), escText(o.torta_doce_recheio),
      escText(o.original_file_name), escText(o.stored_file_name), escNum(o.original_size), escNum(o.compressed_size), escNum(o.compression_percentage), escText(o.mime_type), escText(o.bucket_name), escText(o.storage_path),
      escBool(o.archived), escTs(o.archived_at), escText(o.archive_export_id), escBool(o.storage_deleted), escTs(o.storage_deleted_at), escText(o.deletion_error), escText(o.original_storage_path), escText(o.original_bucket_name),
      escBool(o.isNatal), escBool(o.has_bolo_guirlanda), escNumOrZero(o.bolo_guirlanda_qtd), escBool(o.has_torta_kremosa), escText(o.torta_kremosa_sabor), escText(o.torta_kremosa_adicionais),
      escBool(o.has_torta_natal), escText(o.torta_natal_modelo), escText(o.torta_natal_peso), escText(o.torta_natal_massa), escText(o.torta_natal_recheios_tradicionais), escText(o.torta_natal_recheio_especial),
      escBool(o.has_rabanada), escNumOrZero(o.rabanada_qtd), escBool(o.has_natal_box), escText(o.natal_box_tamanho), escText(o.natal_box_sabor)
    ];

    const fullStmt = `INSERT INTO public.orders (${orderCols.join(", ")}) VALUES (${makeVals(o.receipt_url, o.comprovante, o.items).join(", ")}) ON CONFLICT (protocol) DO UPDATE SET status = EXCLUDED.status, clientname = EXCLUDED.clientname, clientphone = EXCLUDED.clientphone, deliverydate = EXCLUDED.deliverydate, deliverytime = EXCLUDED.deliverytime, totalvalue = EXCLUDED.totalvalue, receipt_url = EXCLUDED.receipt_url, comprovante = EXCLUDED.comprovante, items = EXCLUDED.items, is_natal_order = EXCLUDED.is_natal_order;`;

    if (Buffer.byteLength(fullStmt, "utf8") <= 200 * 1024) {
      return [fullStmt];
    }

    const baseStmt = `INSERT INTO public.orders (${orderCols.join(", ")}) VALUES (${makeVals(null, null, null).join(", ")}) ON CONFLICT (protocol) DO UPDATE SET status = EXCLUDED.status, clientname = EXCLUDED.clientname, clientphone = EXCLUDED.clientphone, deliverydate = EXCLUDED.deliverydate, deliverytime = EXCLUDED.deliverytime, totalvalue = EXCLUDED.totalvalue, is_natal_order = EXCLUDED.is_natal_order;`;
    const protoSql = escText(o.protocol);
    return [
      baseStmt,
      ...appendConcatUpdates("receipt_url", o.receipt_url, protoSql),
      ...appendConcatUpdates("comprovante", o.comprovante, protoSql),
      ...appendConcatUpdates("items", o.items, protoSql)
    ];
  }

  const encomendasNormaisStmts = [];
  const pedidosNatalStmts = [];
  let oIdx = 1;
  for (const o of mergedOrdersByProto.values()) {
    const stmts = buildOrderStmts(o, oIdx++);
    if (o.isNatal) pedidosNatalStmts.push(...stmts);
    else encomendasNormaisStmts.push(...stmts);
  }

  const ddlOrders = `-- ======================================================================
-- 3. ENCOMENDAS & PEDIDOS DE NATAL - ESTRUTURA COMPLETA (public.orders)
-- Execute ESTE arquivo PRIMEIRO antes de importar os arquivos de dados!
-- ======================================================================

CREATE TABLE IF NOT EXISTS public.orders (
  id TEXT PRIMARY KEY,
  protocol TEXT UNIQUE,
  clientname TEXT,
  clientphone TEXT,
  deliverytype TEXT DEFAULT 'retirada',
  deliverydate TEXT,
  deliverytime TEXT,
  totalvalue NUMERIC DEFAULT 0,
  status TEXT DEFAULT 'Pendente',
  receipt_url TEXT,
  comprovante TEXT,
  items TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  has_torta BOOLEAN DEFAULT FALSE,
  torta_tamanho TEXT,
  torta_massa TEXT,
  torta_recheios_tradicionais TEXT,
  torta_recheio_especial TEXT,
  torta_modelo TEXT,
  has_morango_adicional BOOLEAN DEFAULT FALSE,
  morango_tamanho TEXT,
  has_empadao BOOLEAN DEFAULT FALSE,
  empadao_forma TEXT,
  empadao_recheio TEXT,
  empadao_adicionais TEXT,
  has_box BOOLEAN DEFAULT FALSE,
  box_tam TEXT,
  box_sabor TEXT,
  has_mini_salgados BOOLEAN DEFAULT FALSE,
  mini_salgado_qtd TEXT,
  mini_salgado_sabores TEXT,
  has_mini_bolo BOOLEAN DEFAULT FALSE,
  mini_bolo_tipo TEXT,
  mini_bolo_massa TEXT,
  mini_bolo_sabores TEXT,
  has_torta_salgada BOOLEAN DEFAULT FALSE,
  torta_salgada_tamanho TEXT,
  torta_salgada_sabor TEXT,
  has_dia_dos_pais_torta BOOLEAN DEFAULT FALSE,
  dia_dos_pais_torta_tamanho TEXT,
  dia_dos_pais_torta_modelo TEXT,
  dia_dos_pais_torta_massa TEXT,
  dia_dos_pais_torta_recheios TEXT,
  has_dia_dos_pais_coracao_trufado BOOLEAN DEFAULT FALSE,
  has_dia_dos_pais_torta_na_taca BOOLEAN DEFAULT FALSE,
  has_dia_dos_pais_box BOOLEAN DEFAULT FALSE,
  dia_dos_pais_box_sabor TEXT,
  has_torta_doce BOOLEAN DEFAULT FALSE,
  torta_doce_modelo TEXT,
  torta_doce_tamanho TEXT,
  torta_doce_massa TEXT,
  torta_doce_recheio TEXT,
  original_file_name TEXT,
  stored_file_name TEXT,
  original_size BIGINT,
  compressed_size BIGINT,
  compression_percentage NUMERIC(5,2),
  mime_type TEXT,
  bucket_name TEXT DEFAULT 'comprovantes',
  storage_path TEXT,
  archived BOOLEAN NOT NULL DEFAULT FALSE,
  archived_at TIMESTAMPTZ,
  archive_export_id TEXT,
  storage_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  storage_deleted_at TIMESTAMPTZ,
  deletion_error TEXT,
  original_storage_path TEXT,
  original_bucket_name TEXT,
  -- Colunas explícitas de Pedidos de Natal
  is_natal_order BOOLEAN NOT NULL DEFAULT FALSE,
  has_bolo_guirlanda BOOLEAN DEFAULT FALSE,
  bolo_guirlanda_qtd INTEGER DEFAULT 0,
  has_torta_kremosa BOOLEAN DEFAULT FALSE,
  torta_kremosa_sabor TEXT,
  torta_kremosa_adicionais TEXT,
  has_torta_natal BOOLEAN DEFAULT FALSE,
  torta_natal_modelo TEXT,
  torta_natal_peso TEXT,
  torta_natal_massa TEXT,
  torta_natal_recheios_tradicionais TEXT,
  torta_natal_recheio_especial TEXT,
  has_rabanada BOOLEAN DEFAULT FALSE,
  rabanada_qtd INTEGER DEFAULT 0,
  has_natal_box BOOLEAN DEFAULT FALSE,
  natal_box_tamanho TEXT,
  natal_box_sabor TEXT
);

-- Garante que bancos já existentes recebam todas as colunas faltantes
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS clientname TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS clientphone TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS deliverytype TEXT DEFAULT 'retirada';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS deliverydate TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS deliverytime TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS totalvalue NUMERIC DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS receipt_url TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS comprovante TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS items TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS is_natal_order BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS has_bolo_guirlanda BOOLEAN DEFAULT FALSE;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS bolo_guirlanda_qtd INTEGER DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS has_torta_kremosa BOOLEAN DEFAULT FALSE;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS torta_kremosa_sabor TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS torta_kremosa_adicionais TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS has_torta_natal BOOLEAN DEFAULT FALSE;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS torta_natal_modelo TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS torta_natal_peso TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS torta_natal_massa TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS torta_natal_recheios_tradicionais TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS torta_natal_recheio_especial TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS has_rabanada BOOLEAN DEFAULT FALSE;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS rabanada_qtd INTEGER DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS has_natal_box BOOLEAN DEFAULT FALSE;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS natal_box_tamanho TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS natal_box_sabor TEXT;

CREATE INDEX IF NOT EXISTS idx_orders_protocol ON public.orders (protocol);
CREATE INDEX IF NOT EXISTS idx_orders_deliverydate ON public.orders (deliverydate);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_is_natal ON public.orders (is_natal_order);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.orders TO anon, authenticated;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow full access on orders" ON public.orders;
CREATE POLICY "Allow full access on orders"
  ON public.orders FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Views separadas para Encomendas Comuns e Pedidos de Natal
CREATE OR REPLACE VIEW public.vw_encomendas_comuns AS
SELECT * FROM public.orders
WHERE is_natal_order = FALSE AND COALESCE(protocol, '') NOT ILIKE 'NTL-%';

CREATE OR REPLACE VIEW public.vw_pedidos_de_natal AS
SELECT * FROM public.orders
WHERE is_natal_order = TRUE OR COALESCE(protocol, '') ILIKE 'NTL-%';
`;
  fs.writeFileSync(path.join(OUT_DIR, "03_orders_estrutura_encomendas_e_natal.sql"), ddlOrders);

  const encFiles = writeChunkedSql("04_encomendas_dados", "-- Encomendas Comuns (dados)", encomendasNormaisStmts);
  const natalFiles = writeChunkedSql("05_pedidos_de_natal_dados", "-- Pedidos de Natal (dados)", pedidosNatalStmts);

  // =========================================================================
  // 5. SAK's & SUPORTE (saks_tickets, support_messages)
  // =========================================================================
  const supaSaks = await fetchSupaAll("saks_tickets");
  const fbSaks = await fetchFbAll("saks_tickets");
  const supaSupp = await fetchSupaAll("support_messages");
  const fbSupp = await fetchFbAll("support_messages");

  const saksMap = new Map();
  for (const s of [...fbSaks, ...supaSaks]) {
    const key = String(s.protocolo || s.id || s._fbId || "");
    if (key) saksMap.set(key, s);
  }
  const saksStmts = [];
  let sIdx = 1;
  for (const s of saksMap.values()) {
    const sid = String(s.id || s._fbId || `sak_${sIdx++}`);
    saksStmts.push(
      `INSERT INTO public.saks_tickets (id, protocolo, nome_completo, telefone_contato, email, melhor_horario, numero_pedido, data_compra, data_retirada, produto_especifico, valor_pago, descricao_problema, quando_ocorreu, unidade_ocorrencia, quem_atendeu, timestamp, tipo, origem, status) VALUES (${escText(sid)}, ${escText(s.protocolo || s.protocol)}, ${escText(s.nome_completo || s.nomeCompleto)}, ${escText(s.telefone_contato || s.telefoneContato)}, ${escText(s.email)}, ${escText(s.melhor_horario || s.melhorHorario)}, ${escText(s.numero_pedido || s.numeroPedido)}, ${escText(s.data_compra || s.dataCompra)}, ${escText(s.data_retirada || s.dataRetirada)}, ${escText(s.produto_especifico || s.produtoEspecifico)}, ${escText(s.valor_pago || s.valorPago)}, ${escText(s.descricao_problema || s.descricaoProblema)}, ${escText(s.quando_ocorreu || s.quandoOcorreu)}, ${escText(s.unidade_ocorrencia || s.unidadeOcorrencia)}, ${escText(s.quem_atendeu || s.quemAtendeu)}, ${escTsOrNow(s.timestamp)}, ${escText(s.tipo)}, ${escText(s.origem)}, ${escText(s.status || "Pendente")}) ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, descricao_problema = EXCLUDED.descricao_problema;`
    );
  }

  const suppMap = new Map();
  for (const sm of [...fbSupp, ...supaSupp]) {
    const key = String(sm.protocolo || sm.id || sm._fbId || "");
    if (key) suppMap.set(key, sm);
  }
  const suppStmts = [];
  let smIdx = 1;
  for (const sm of suppMap.values()) {
    const smid = String(sm.id || sm._fbId || `sup_${smIdx++}`);
    suppStmts.push(
      `INSERT INTO public.support_messages (id, protocolo, nome_completo, assunto_principal, descricao_assunto, telefone_retorno, numero_pedido, timestamp, origem, status) VALUES (${escText(smid)}, ${escText(sm.protocolo || sm.protocol)}, ${escText(sm.nome_completo || sm.nomeCompleto)}, ${escText(sm.assunto_principal || sm.assuntoPrincipal)}, ${escText(sm.descricao_assunto || sm.descricaoAssunto)}, ${escText(sm.telefone_retorno || sm.telefoneRetorno)}, ${escText(sm.numero_pedido || sm.numeroPedido)}, ${escTsOrNow(sm.timestamp)}, ${escText(sm.origem)}, ${escText(sm.status || "Pendente")}) ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, descricao_assunto = EXCLUDED.descricao_assunto;`
    );
  }

  const ddlSaksSuporte = `-- ======================================================================
-- 5. SAK's (OUVIDORIA) & SUPORTE (saks_tickets, support_messages)
-- ======================================================================

CREATE TABLE IF NOT EXISTS public.saks_tickets (
  id TEXT PRIMARY KEY,
  protocolo TEXT,
  nome_completo TEXT,
  telefone_contato TEXT,
  email TEXT,
  melhor_horario TEXT,
  numero_pedido TEXT,
  data_compra TEXT,
  data_retirada TEXT,
  produto_especifico TEXT,
  valor_pago TEXT,
  descricao_problema TEXT,
  quando_ocorreu TEXT,
  unidade_ocorrencia TEXT,
  quem_atendeu TEXT,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  tipo TEXT,
  origem TEXT,
  status TEXT DEFAULT 'Pendente'
);

CREATE TABLE IF NOT EXISTS public.support_messages (
  id TEXT PRIMARY KEY,
  protocolo TEXT,
  nome_completo TEXT,
  assunto_principal TEXT,
  descricao_assunto TEXT,
  telefone_retorno TEXT,
  numero_pedido TEXT,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  origem TEXT,
  status TEXT DEFAULT 'Pendente'
);

ALTER TABLE public.saks_tickets ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Pendente';
ALTER TABLE public.support_messages ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Pendente';
ALTER TABLE public.support_messages ADD COLUMN IF NOT EXISTS numero_pedido TEXT;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.saks_tickets, public.support_messages TO anon, authenticated;

ALTER TABLE public.saks_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow full access on saks_tickets" ON public.saks_tickets;
CREATE POLICY "Allow full access on saks_tickets" ON public.saks_tickets FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow full access on support_messages" ON public.support_messages;
CREATE POLICY "Allow full access on support_messages" ON public.support_messages FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
`;
  const saksFiles = writeChunkedSql("06_saks_e_suporte", ddlSaksSuporte, [...saksStmts, ...suppStmts]);

  // =========================================================================
  // 6. ENDEREÇOS / UNIDADES (store_units)
  // =========================================================================
  const enderecosSql = `-- ======================================================================
-- 6. ENDEREÇOS DAS UNIDADES / LOJAS KAROLÍCIAS (public.store_units)
-- Extraído das 7 unidades oficiais em São Luís - MA
-- ======================================================================

CREATE TABLE IF NOT EXISTS public.store_units (
  id TEXT PRIMARY KEY,
  display_order INTEGER NOT NULL DEFAULT 0,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  complement TEXT,
  city TEXT NOT NULL DEFAULT 'São Luís',
  state TEXT NOT NULL DEFAULT 'MA',
  phone TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  is_matriz BOOLEAN NOT NULL DEFAULT FALSE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_units TO anon, authenticated;
ALTER TABLE public.store_units ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow full access on store_units" ON public.store_units;
CREATE POLICY "Allow full access on store_units" ON public.store_units FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

INSERT INTO public.store_units (id, display_order, name, address, complement, city, state, phone, whatsapp, is_matriz, active) VALUES
  ('loja-sede-cohama', 1, '1. Loja Sede Cohama', 'Na rua do curso evolução, atrás do Mateus supermercados da Cohama', 'Loja Sede Matriz • Ponto oficial de retirada de encomendas de tortas e doces', 'São Luís', 'MA', '(98) 99111-4048', '5598991114048', TRUE, TRUE),
  ('loja-potiguar-cohama', 2, '2. Loja Potiguar Cohama', 'Home Center Potiguar - Av. Daniel de La Touche, Cohama, São Luís - MA', 'Cafeteria e vitrine de sobremesas no box, fatias e salgados', 'São Luís', 'MA', '(98) 99994-8219', '5598999948219', FALSE, TRUE),
  ('loja-cohatrac', 3, '3. Loja Cohatrac', 'Praça de alimentação do Shopping Passeio - Cohatrac IV, São Luís - MA', 'Quiosque na praça de alimentação • Fatias gourmets, mini bolos e cafés', 'São Luís', 'MA', '(98) 99204-1311', '5598992041311', FALSE, TRUE),
  ('potiguar-cohafuma', 4, '4. Potiguar Cohafuma', 'Home Center Potiguar - Av. Jerônimo de Albuquerque, Cohafuma, São Luís - MA', 'Cafeteria e delícias a pronta entrega para seu lanche ou sobremesa', 'São Luís', 'MA', '(98) 99994-8138', '5598999948138', FALSE, TRUE),
  ('potiguar-olho-dagua', 5, '5. Potiguar Olho d''Água', 'Home Center Potiguar - Av. dos Holandeses, Olho d''Água, São Luís - MA', 'Atendimento express com doces no box, fatias frescas e cafés gelados', 'São Luís', 'MA', '(98) 9994-8222', '559899948222', FALSE, TRUE),
  ('potiguar-forquilha', 6, '6. Potiguar Forquilha', 'Home Center Potiguar - Rodovia MA-201, Forquilha, São Luís - MA', 'Ponto express na loja Potiguar com cardápio recheado', 'São Luís', 'MA', '(98) 99994-8182', '5598999948182', FALSE, TRUE),
  ('peninsula-la-ville-mall', 7, '7. Península (La Ville Mall)', 'La Ville Mall - Península da Ponta d''Areia, São Luís - MA', 'Área gastronômica da Península • Sobremesas no Box, cafés artesanais e fatias', 'São Luís', 'MA', '(98) 98432-6295', '5598984326295', FALSE, TRUE)
ON CONFLICT (id) DO UPDATE SET
  display_order = EXCLUDED.display_order,
  name = EXCLUDED.name,
  address = EXCLUDED.address,
  complement = EXCLUDED.complement,
  phone = EXCLUDED.phone,
  whatsapp = EXCLUDED.whatsapp,
  is_matriz = EXCLUDED.is_matriz,
  active = EXCLUDED.active;
`;
  fs.writeFileSync(path.join(OUT_DIR, "07_enderecos.sql"), enderecosSql);

  // =========================================================================
  // 7. CHAT & PRESENÇA ONLINE (chat_messages, user_presence)
  // =========================================================================
  const supaChats = await fetchSupaAll("chat_messages");
  const fbChats = await fetchFbAll("chat_messages");
  const supaPresence = await fetchSupaAll("user_presence");

  const chatMap = new Map();
  for (const m of [...fbChats, ...supaChats]) {
    const key = String(m.id || m._fbId || `${m.sender_email}_${m.receiver_email}_${m.created_at}`);
    chatMap.set(key, m);
  }
  const chatStmts = [];
  let cIdx = 1;
  for (const m of chatMap.values()) {
    const cid = String(m.id || m._fbId || `msg_${cIdx++}`);
    chatStmts.push(
      `INSERT INTO public.chat_messages (id, sender_email, receiver_email, message, read, created_at) VALUES (${escText(cid)}, ${escTextNotNull(m.sender_email, "")}, ${escTextNotNull(m.receiver_email, "")}, ${escTextNotNull(m.message, "")}, ${escBool(m.read)}, ${escTsOrNow(m.created_at)}) ON CONFLICT (id) DO UPDATE SET read = EXCLUDED.read, message = EXCLUDED.message;`
    );
  }

  const presMap = new Map();
  for (const p of supaPresence) {
    if (p.email) presMap.set(String(p.email).toLowerCase(), p);
  }
  const presStmts = [];
  for (const p of presMap.values()) {
    presStmts.push(
      `INSERT INTO public.user_presence (email, last_active_at) VALUES (${escTextNotNull(p.email, "")}, ${escTsOrNow(p.last_active_at)}) ON CONFLICT (email) DO UPDATE SET last_active_at = EXCLUDED.last_active_at;`
    );
  }

  const ddlChat = `-- ======================================================================
-- 7. CHAT & PRESENÇA ONLINE (chat_messages, user_presence)
-- ======================================================================

CREATE TABLE IF NOT EXISTS public.chat_messages (
  id TEXT PRIMARY KEY,
  sender_email TEXT NOT NULL,
  receiver_email TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_presence (
  email TEXT PRIMARY KEY,
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_sender_receiver ON public.chat_messages (sender_email, receiver_email, created_at);
CREATE INDEX IF NOT EXISTS idx_chat_receiver_unread ON public.chat_messages (receiver_email, read);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_messages, public.user_presence TO anon, authenticated;

ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_presence ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow full access on chat_messages" ON public.chat_messages;
CREATE POLICY "Allow full access on chat_messages" ON public.chat_messages FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow full access on user_presence" ON public.user_presence;
CREATE POLICY "Allow full access on user_presence" ON public.user_presence FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
`;
  const chatFiles = writeChunkedSql("08_chat", ddlChat, [...chatStmts, ...presStmts]);

  // =========================================================================
  // 8. STORAGE (bucket 'comprovantes' + RLS + storage_exports + storage_export_items)
  // =========================================================================
  const supaExports = await fetchSupaAll("storage_exports");
  const fbExports = await fetchFbAll("storage_exports");
  const fbExportItems = await fetchFbAll("storage_export_items");

  const exportsMap = new Map();
  for (const e of [...fbExports, ...supaExports]) {
    const eid = String(e.id || e._fbId || "");
    if (eid) exportsMap.set(eid, e);
  }
  const exportStmts = [];
  for (const e of exportsMap.values()) {
    const eid = String(e.id || e._fbId);
    exportStmts.push(
      `INSERT INTO public.storage_exports (id, status, filter_data, total_orders, total_files, total_bytes, exported_files, exported_bytes, deleted_files, deleted_bytes, failed_files, created_by, created_at, export_completed_at, deletion_confirmed_at, deletion_completed_at, report_path, error_message) VALUES (${escText(eid)}, ${escTextNotNull(e.status, "pending")}, ${e.filter_data ? esc(e.filter_data) : "NULL"}, ${escNumOrZero(e.total_orders)}, ${escNumOrZero(e.total_files)}, ${escNumOrZero(e.total_bytes)}, ${escNumOrZero(e.exported_files)}, ${escNumOrZero(e.exported_bytes)}, ${escNumOrZero(e.deleted_files)}, ${escNumOrZero(e.deleted_bytes)}, ${escNumOrZero(e.failed_files)}, ${escText(e.created_by)}, ${escTsOrNow(e.created_at)}, ${escTs(e.export_completed_at)}, ${escTs(e.deletion_confirmed_at)}, ${escTs(e.deletion_completed_at)}, ${escText(e.report_path)}, ${escText(e.error_message)}) ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status;`
    );
  }

  const exportItemStmts = [];
  for (const it of fbExportItems) {
    const iid = String(it.id || it._fbId);
    if (!exportsMap.has(String(it.export_id))) continue;
    exportItemStmts.push(
      `INSERT INTO public.storage_export_items (id, export_id, order_id, attachment_id, bucket_name, storage_path, original_file_name, mime_type, file_size, zip_part_name, zip_internal_path, export_status, export_checksum, deletion_status, deletion_error, exported_at, deleted_at, created_at) VALUES (${escText(iid)}, ${escTextNotNull(it.export_id, "")}, ${escText(it.order_id)}, ${escText(it.attachment_id)}, ${escTextNotNull(it.bucket_name, "comprovantes")}, ${escTextNotNull(it.storage_path, "")}, ${escText(it.original_file_name)}, ${escText(it.mime_type)}, ${escNum(it.file_size)}, ${escText(it.zip_part_name)}, ${escText(it.zip_internal_path)}, ${escTextNotNull(it.export_status, "pending")}, ${escText(it.export_checksum)}, ${escTextNotNull(it.deletion_status, "pending")}, ${escText(it.deletion_error)}, ${escTs(it.exported_at)}, ${escTs(it.deleted_at)}, ${escTsOrNow(it.created_at)}) ON CONFLICT (id) DO UPDATE SET export_status = EXCLUDED.export_status, deletion_status = EXCLUDED.deletion_status;`
    );
  }

  const ddlStorage = `-- ======================================================================
-- 8. STORAGE (Bucket 'comprovantes', RLS e Tabelas de Exportação/Limpeza)
-- ======================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'comprovantes',
  'comprovantes',
  TRUE,
  52428800,
  ARRAY['image/*', 'application/pdf']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = TRUE,
  file_size_limit = 52428800,
  allowed_mime_types = ARRAY['image/*', 'application/pdf']::text[];

DROP POLICY IF EXISTS "Permitir select comprovantes" ON storage.objects;
CREATE POLICY "Permitir select comprovantes"
  ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'comprovantes');

DROP POLICY IF EXISTS "Permitir insert comprovantes" ON storage.objects;
CREATE POLICY "Permitir insert comprovantes"
  ON storage.objects FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'comprovantes');

DROP POLICY IF EXISTS "Permitir update comprovantes" ON storage.objects;
CREATE POLICY "Permitir update comprovantes"
  ON storage.objects FOR UPDATE TO anon, authenticated USING (bucket_id = 'comprovantes') WITH CHECK (bucket_id = 'comprovantes');

DROP POLICY IF EXISTS "Permitir delete comprovantes" ON storage.objects;
CREATE POLICY "Permitir delete comprovantes"
  ON storage.objects FOR DELETE TO anon, authenticated USING (bucket_id = 'comprovantes');

CREATE TABLE IF NOT EXISTS public.storage_exports (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'pending',
  filter_data JSONB,
  total_orders INTEGER NOT NULL DEFAULT 0,
  total_files INTEGER NOT NULL DEFAULT 0,
  total_bytes BIGINT NOT NULL DEFAULT 0,
  exported_files INTEGER NOT NULL DEFAULT 0,
  exported_bytes BIGINT NOT NULL DEFAULT 0,
  deleted_files INTEGER NOT NULL DEFAULT 0,
  deleted_bytes BIGINT NOT NULL DEFAULT 0,
  failed_files INTEGER NOT NULL DEFAULT 0,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  export_completed_at TIMESTAMPTZ,
  deletion_confirmed_at TIMESTAMPTZ,
  deletion_completed_at TIMESTAMPTZ,
  report_path TEXT,
  error_message TEXT
);

CREATE TABLE IF NOT EXISTS public.storage_export_items (
  id TEXT PRIMARY KEY,
  export_id TEXT NOT NULL REFERENCES public.storage_exports(id) ON DELETE CASCADE,
  order_id TEXT,
  attachment_id TEXT,
  bucket_name TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  original_file_name TEXT,
  mime_type TEXT,
  file_size BIGINT,
  zip_part_name TEXT,
  zip_internal_path TEXT,
  export_status TEXT NOT NULL DEFAULT 'pending',
  export_checksum TEXT,
  deletion_status TEXT NOT NULL DEFAULT 'pending',
  deletion_error TEXT,
  exported_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.storage_exports, public.storage_export_items TO anon, authenticated;

ALTER TABLE public.storage_exports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.storage_export_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow full access on storage_exports" ON public.storage_exports;
CREATE POLICY "Allow full access on storage_exports" ON public.storage_exports FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow full access on storage_export_items" ON public.storage_export_items;
CREATE POLICY "Allow full access on storage_export_items" ON public.storage_export_items FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
`;
  const storageFiles = writeChunkedSql("09_storage", ddlStorage, [...exportStmts, ...exportItemStmts]);

  console.log("Generated modular SQL files in public/sql:");
  console.log("  Bloqueios: 01_bloqueios.sql");
  console.log("  Admin:", adminFiles, `(gestores=${gestorStmts.length}, users=${userStmts.length}, logs=${logStmts.length})`);
  console.log("  Orders DDL: 03_orders_estrutura_encomendas_e_natal.sql");
  console.log("  Encomendas:", encFiles, `(${encomendasNormaisStmts.length} rows)`);
  console.log("  Pedidos de Natal:", natalFiles, `(${pedidosNatalStmts.length} rows)`);
  console.log("  SAKs & Suporte:", saksFiles, `(saks=${saksStmts.length}, suporte=${suppStmts.length})`);
  console.log("  Endereços: 07_enderecos.sql (7 unidades)");
  console.log("  Chat:", chatFiles, `(msgs=${chatStmts.length}, presence=${presStmts.length})`);
  console.log("  Storage:", storageFiles, `(exports=${exportStmts.length}, items=${exportItemStmts.length})`);
}

generate().catch(err => {
  console.error("Generation error:", err);
  process.exit(1);
});
