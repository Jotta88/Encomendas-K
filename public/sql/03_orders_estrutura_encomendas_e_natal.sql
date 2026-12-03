-- ======================================================================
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
