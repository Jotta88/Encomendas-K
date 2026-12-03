-- ======================================================================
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
VALUES ('blocked_configs', '{"miniSalgadoQtds":[],"empadaoFormas":[],"tortaKremosaSabores":[],"closeAfter19":false,"boxTamanhos":["P","M","G"],"isStoreClosed":false,"natalEmpadaoAdicionais":[],"tortaKremosaAdicionais":[],"tortaNatalPesos":[],"natalEmpadaoFormas":[],"tortaSalgadaSabores":["frango_passas","camarao","frango"],"rabanadaBlocked":false,"recheiosTradicionais":[],"natalEmpadaoRecheios":[],"recheiosEspeciais":["ninho_morango"],"boloGuirlandaBlocked":false,"models":[],"adicionaisTorta":["morangos_extras"],"natalBoxSabores":[],"_updatedAt":1796304232954,"empadaoRecheios":[],"miniBoloSabores":["Brigadeiro","Leite Ninho","Doce de Leite","Brigadeiro Branco"],"miniBoloMassas":["chocolate","branca"],"hours":["2026-12-24|00:00","2026-12-24|06:00","2026-12-24|01:00","2026-12-24|07:00","2026-12-24|02:00","2026-12-24|08:00","2026-12-24|03:00","2026-12-24|09:00","2026-12-24|04:00","2026-12-24|05:00","2026-12-24|11:00","2026-12-24|15:00","2026-12-24|16:00","2026-12-24|17:00","2026-12-24|23:00","2026-12-24|22:00","2026-12-24|21:00","2026-12-24|20:00","2026-12-24|19:00","2026-12-24|18:00"],"massas":[],"boxSabores":["surpresa_uva","maracuja_choc_preto","limao","ferrero_rocher","ninho_morangos","maracuja_choc_branco","ninho_frutas_vermelhas","chocolate_morangos","ouro_branco","abacaxi","sonho_valsa"],"tortaNatalRecheiosEspeciais":[],"miniBoloTipos":["1","2"],"empadaoAdicionais":[],"tortaNatalModelos":[],"sizes":[],"tortaNatalRecheiosTradicionais":[],"natalBoxTamanhos":[],"miniSalgadoSabores":[],"dates":["2026-07-24"],"tortaNatalMassas":[],"natalBlocked":false}'::jsonb, '2026-12-03T13:23:52.954Z')
ON CONFLICT (id) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = EXCLUDED.updated_at;
