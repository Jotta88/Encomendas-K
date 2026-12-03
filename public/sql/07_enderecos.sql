-- ======================================================================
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
