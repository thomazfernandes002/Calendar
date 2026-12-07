-- Calendário de Serviços: cadastro e permissões de funcionários
-- Execute no SQL Editor do Supabase.
-- Não apaga os funcionários existentes nem o histórico de serviços.

CREATE TABLE IF NOT EXISTS public.funcionarios (
  nome TEXT PRIMARY KEY,
  cor TEXT NOT NULL DEFAULT '#2563eb'
);

ALTER TABLE public.funcionarios
  ADD COLUMN IF NOT EXISTS cor TEXT NOT NULL DEFAULT '#2563eb';

INSERT INTO public.funcionarios (nome, cor)
VALUES
  ('Novail Donizetti', '#2563eb'),
  ('Adelson de Lima', '#dc2626'),
  ('Lindomar Rodrigues Silva', '#16a34a'),
  ('Sebastião Maia', '#9333ea'),
  ('Guilherme Amancio', '#ea580c'),
  ('João Vitor Braga', '#0891b2'),
  ('Thiago Bento', '#be185d'),
  ('José Ferreira', '#ca8a04'),
  ('Tulio Rafael', '#4f46e5')
ON CONFLICT (nome) DO NOTHING;

ALTER TABLE public.funcionarios ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Funcionarios visualizar" ON public.funcionarios;
DROP POLICY IF EXISTS "Funcionarios adicionar" ON public.funcionarios;
DROP POLICY IF EXISTS "Funcionarios atualizar" ON public.funcionarios;
DROP POLICY IF EXISTS "Funcionarios remover" ON public.funcionarios;

CREATE POLICY "Funcionarios visualizar"
ON public.funcionarios FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.perfis
  WHERE id = auth.uid()
    AND papel IN ('visualizador', 'contribuidor', 'admin')
));

CREATE POLICY "Funcionarios adicionar"
ON public.funcionarios FOR INSERT TO authenticated
WITH CHECK (EXISTS (
  SELECT 1 FROM public.perfis
  WHERE id = auth.uid()
    AND papel IN ('contribuidor', 'admin')
));

CREATE POLICY "Funcionarios atualizar"
ON public.funcionarios FOR UPDATE TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.perfis
  WHERE id = auth.uid() AND papel = 'admin'
))
WITH CHECK (EXISTS (
  SELECT 1 FROM public.perfis
  WHERE id = auth.uid() AND papel = 'admin'
));

CREATE POLICY "Funcionarios remover"
ON public.funcionarios FOR DELETE TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.perfis
  WHERE id = auth.uid() AND papel = 'admin'
));
