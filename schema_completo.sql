-- =========================================================
-- Arquivo de Configuração de Storage e Limpeza de Tabelas
-- =========================================================

-- 1. Remoção das tabelas que não serão mais usadas no Supabase (migradas para o Firebase)
DROP TABLE IF EXISTS public.orders CASCADE;
DROP TABLE IF EXISTS public.saks_tickets CASCADE;
DROP TABLE IF EXISTS public.support_messages CASCADE;
DROP TABLE IF EXISTS public.app_users CASCADE;
DROP TABLE IF EXISTS public.chat_messages CASCADE;
DROP TABLE IF EXISTS public.storage_export_items CASCADE;
DROP TABLE IF EXISTS public.storage_exports CASCADE;

-- 2. Criação do Bucket de Storage (se não existir)
INSERT INTO storage.buckets (id, name, public)
VALUES ('comprovantes', 'comprovantes', false)
ON CONFLICT (id) DO NOTHING;

-- 3. Políticas do Storage para o bucket 'comprovantes'
DROP POLICY IF EXISTS "Permitir delete comprovantes anon" ON storage.objects;
CREATE POLICY "Permitir delete comprovantes anon" ON storage.objects FOR DELETE TO anon USING (bucket_id = 'comprovantes');

DROP POLICY IF EXISTS "Permitir delete comprovantes auth" ON storage.objects;
CREATE POLICY "Permitir delete comprovantes auth" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'comprovantes');

DROP POLICY IF EXISTS "Permitir select comprovantes anon" ON storage.objects;
CREATE POLICY "Permitir select comprovantes anon" ON storage.objects FOR SELECT TO anon USING (bucket_id = 'comprovantes');

DROP POLICY IF EXISTS "Permitir select comprovantes auth" ON storage.objects;
CREATE POLICY "Permitir select comprovantes auth" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'comprovantes');

DROP POLICY IF EXISTS "Permitir insert comprovantes anon" ON storage.objects;
CREATE POLICY "Permitir insert comprovantes anon" ON storage.objects FOR INSERT TO anon WITH CHECK (bucket_id = 'comprovantes');

DROP POLICY IF EXISTS "Permitir insert comprovantes auth" ON storage.objects;
CREATE POLICY "Permitir insert comprovantes auth" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'comprovantes');
