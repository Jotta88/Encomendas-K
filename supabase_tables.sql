-- Crie a tabela para os SAKs (Sistema de Atendimento Karolícias)
CREATE TABLE public.saks_tickets (
    id BIGSERIAL PRIMARY KEY,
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
    origem TEXT
);

-- Habilitar permissões de escrita e leitura anon para SAKs
GRANT SELECT, INSERT, UPDATE ON public.saks_tickets TO anon;
GRANT SELECT, INSERT, UPDATE ON public.saks_tickets TO authenticated;

-- Crie a tabela para o Suporte
CREATE TABLE public.support_messages (
    id BIGSERIAL PRIMARY KEY,
    protocolo TEXT,
    nome_completo TEXT,
    assunto_principal TEXT,
    descricao_assunto TEXT,
    telefone_retorno TEXT,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    origem TEXT
);

-- Habilitar permissões de escrita e leitura anon para Suporte
GRANT SELECT, INSERT, UPDATE ON public.support_messages TO anon;
GRANT SELECT, INSERT, UPDATE ON public.support_messages TO authenticated;

-- Habilitar RLS e Políticas para Suporte
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anonymous insert on support_messages" 
ON public.support_messages 
FOR INSERT 
TO anon, authenticated 
WITH CHECK (true);

CREATE POLICY "Allow anonymous select on support_messages" 
ON public.support_messages 
FOR SELECT 
TO anon, authenticated 
USING (true);

CREATE POLICY "Allow anonymous update on support_messages" 
ON public.support_messages 
FOR UPDATE
TO anon, authenticated 
USING (true);

-- Habilitar RLS e Políticas para SAKs
ALTER TABLE public.saks_tickets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anonymous insert on saks_tickets" 
ON public.saks_tickets 
FOR INSERT 
TO anon, authenticated 
WITH CHECK (true);

CREATE POLICY "Allow anonymous select on saks_tickets" 
ON public.saks_tickets 
FOR SELECT 
TO anon, authenticated 
USING (true);

CREATE POLICY "Allow anonymous update on saks_tickets" 
ON public.saks_tickets 
FOR UPDATE
TO anon, authenticated 
USING (true);

-- CREATE app_users TABLE
CREATE TABLE IF NOT EXISTS public.app_users (
    id BIGSERIAL PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    nome TEXT,
    telefone TEXT,
    data_nascimento TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Habilitar permissões de escrita e leitura anon para app_users
GRANT SELECT, INSERT, UPDATE ON public.app_users TO anon;
GRANT SELECT, INSERT, UPDATE ON public.app_users TO authenticated;

-- Habilitar RLS e Políticas para app_users
ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anonymous insert on app_users" 
ON public.app_users 
FOR INSERT 
TO anon, authenticated 
WITH CHECK (true);

CREATE POLICY "Allow anonymous select on app_users" 
ON public.app_users 
FOR SELECT 
TO anon, authenticated 
USING (true);

CREATE POLICY "Allow anonymous update on app_users" 
ON public.app_users 
FOR UPDATE
TO anon, authenticated 
USING (true);

-- Tabela para Chat Messages
CREATE TABLE IF NOT EXISTS public.chat_messages (
    id BIGSERIAL PRIMARY KEY,
    sender_email TEXT NOT NULL,
    receiver_email TEXT NOT NULL,
    message TEXT NOT NULL,
    read BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Habilitar permissões de escrita e leitura anon para chat_messages
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_messages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_messages TO authenticated;

-- Habilitar RLS e Políticas para chat_messages
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anonymous insert on chat_messages" 
ON public.chat_messages 
FOR INSERT 
TO anon, authenticated 
WITH CHECK (true);

CREATE POLICY "Allow anonymous select on chat_messages" 
ON public.chat_messages 
FOR SELECT 
TO anon, authenticated 
USING (true);

CREATE POLICY "Allow anonymous update on chat_messages" 
ON public.chat_messages 
FOR UPDATE
TO anon, authenticated 
USING (true);

-- Importante: para que a tabela orders funcione com as colunas ausentes:
-- ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS receipt_url TEXT;
-- (A imagem é salva no Storage bucket 'comprovantes' e lida de lá, 
-- mas se preferir pode manter na tabela também)

-- ATUALIZAÇÃO SAKS / SUPORTE - Colunas de Status
ALTER TABLE public.saks_tickets ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Pendente';
ALTER TABLE public.support_messages ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Pendente';

-- ATUALIZAÇÃO USUÁRIOS
ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS nome TEXT;
ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS telefone TEXT;
ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS data_nascimento TEXT;

-- ATUALIZAÇÃO DA TABELA ORDERS
-- Para garantir que a ficha detalhada tenha todos os campos salvos
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS has_torta BOOLEAN;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS torta_tamanho TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS torta_massa TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS torta_recheios_tradicionais TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS torta_recheio_especial TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS torta_modelo TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS has_morango_adicional BOOLEAN;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS morango_tamanho TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS has_empadao BOOLEAN;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS empadao_forma TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS empadao_recheio TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS empadao_adicionais TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS has_box BOOLEAN;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS box_tam TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS box_sabor TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS has_mini_salgados BOOLEAN;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS mini_salgado_qtd TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS mini_salgado_sabores TEXT;

-- NOVAS COLUNAS ADICIONADAS
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS has_mini_bolo BOOLEAN;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS mini_bolo_tipo TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS mini_bolo_massa TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS mini_bolo_sabores TEXT;

ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS has_torta_salgada BOOLEAN;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS torta_salgada_tamanho TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS torta_salgada_sabor TEXT;

ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS has_dia_dos_pais_torta BOOLEAN;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS dia_dos_pais_torta_tamanho TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS dia_dos_pais_torta_modelo TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS dia_dos_pais_torta_massa TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS dia_dos_pais_torta_recheios TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS has_dia_dos_pais_coracao_trufado BOOLEAN;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS has_dia_dos_pais_torta_na_taca BOOLEAN;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS has_dia_dos_pais_box BOOLEAN;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS dia_dos_pais_box_sabor TEXT;

-- TORTA DOCE COLUMNS
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS has_torta_doce BOOLEAN;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS torta_doce_modelo TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS torta_doce_tamanho TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS torta_doce_massa TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS torta_doce_recheio TEXT;


-- ATUALIZAÇÃO PARA METADADOS DE COMPRESSÃO (ORDERS)
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS original_file_name TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS stored_file_name TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS original_size BIGINT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS compressed_size BIGINT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS compression_percentage NUMERIC(5,2);
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS mime_type TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS bucket_name TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS storage_path TEXT;

-- ATUALIZAÇÃO PARA STATUS DE ARQUIVAMENTO (ORDERS)
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS archived BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS archive_export_id UUID;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS storage_deleted BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS storage_deleted_at TIMESTAMPTZ;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS deletion_error TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS original_storage_path TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS original_bucket_name TEXT;

-- TABELAS PARA CONTROLE DE EXPORTAÇÃO E LIMPEZA
CREATE TABLE IF NOT EXISTS public.storage_exports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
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
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  export_id UUID NOT NULL REFERENCES public.storage_exports(id) ON DELETE CASCADE,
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

GRANT SELECT, INSERT, UPDATE, DELETE ON public.storage_exports TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.storage_exports TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.storage_export_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.storage_export_items TO authenticated;

ALTER TABLE public.storage_exports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.storage_export_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anon access to storage_exports" ON public.storage_exports FOR ALL USING (true);
CREATE POLICY "Allow anon access to storage_export_items" ON public.storage_export_items FOR ALL USING (true);

-- POLÍTICAS DE RLS DO SUPABASE STORAGE PARA O BUCKET 'comprovantes'
-- Como por padrão o Supabase Storage bloqueia a exclusão de arquivos por usuários sem permissão explícita,
-- precisamos dessa política para permitir que a API de exclusão oficial remova os arquivos do bucket 'comprovantes'.
-- Execute estas instruções no SQL Editor do Supabase se a exclusão física de arquivos não estiver ocorrendo:

CREATE POLICY "Permitir exclusao de comprovantes por anon e auth"
ON storage.objects
FOR DELETE
TO anon, authenticated
USING (bucket_id = 'comprovantes');

CREATE POLICY "Permitir selecao de comprovantes por anon e auth"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'comprovantes');

CREATE POLICY "Permitir insercao de comprovantes por anon e auth"
ON storage.objects
FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'comprovantes');

