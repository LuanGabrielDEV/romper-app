-- =============================================================================
-- Romper por Dentro — seed de DESENVOLVIMENTO (S1-06)
-- -----------------------------------------------------------------------------
-- Conteúdo fictício para desenvolver e testar a jornada. Idempotente: rodar de
-- novo atualiza, nunca duplica. Usuárias de teste e upload dos áudios ficam no
-- scripts/seed-dev.ts (Auth e Storage não se semeiam por SQL no Supabase).
--
-- Áudios: supabase/seed-assets/audio-ficticio-0{1,2,3}.mp3 (20, 30 e 40 s), enviados
-- pelo script como seed/<trilha>-dia-NN.mp3, em rodízio (dia 1 → 20 s, 2 → 30 s, 3 → 40 s…).
-- Conferido por supabase/tests/seed_check.sql (rodado no npm run db:test).
-- =============================================================================

-- Trava: nunca semear um banco com cobrança real (protege a produção).
do $$
begin
  if exists (select 1 from public.payments)
     or exists (select 1 from public.subscriptions where status in ('active', 'past_due')) then
    raise exception 'seed recusado: este banco tem pagamentos ou assinaturas reais (seed é só para desenvolvimento)';
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- Dias das trilhas (metadados)
-- -----------------------------------------------------------------------------
with dias (stage, day_number, title, summary, access_tier, publish_in_days) as (
  values
    ('reconhecer'::public.romper_stage, 1, 'Onde você está agora', 'Um retrato honesto do seu momento, sem julgamento.', 'free'::public.access_tier, null::integer),
    ('reconhecer', 2, 'O peso do que você carrega', 'Nomear o que pesa é o primeiro alívio.', 'free', null),
    ('reconhecer', 3, 'As vozes que você aprendeu a ouvir', 'De quem são as frases que você repete para si?', 'paid', null),
    ('reconhecer', 4, 'Ciclos que se repetem', 'Perceber o padrão é o começo de mudá-lo.', 'paid', null),
    ('reconhecer', 5, 'O que o seu corpo avisa', 'Cansaço, aperto, insônia: sinais que pedem escuta.', 'paid', null),
    ('reconhecer', 6, 'Os papéis que você veste', 'Filha, mãe, profissional: e você, onde fica?', 'paid', null),
    ('reconhecer', 7, 'O medo de desagradar', 'Quanto de você fica de fora para caber nos outros.', 'paid', null),
    ('reconhecer', 8, 'O que você já superou', 'Lembrar a própria força muda a forma de olhar o agora.', 'paid', null),
    ('reconhecer', 9, 'O que você quer de verdade', 'Separar o desejo seu do desejo que esperam de você.', 'paid', null),
    ('reconhecer', 10, 'Reconhecer para romper', 'Fechamento da trilha: o que ficou claro para você.', 'paid', 7),
    ('romper', 1, 'O primeiro não', 'Um limite pequeno, dito com calma.', 'paid', null),
    ('romper', 2, 'Soltar a culpa', 'A culpa não é prova de amor.', 'paid', null),
    ('romper', 3, 'Espaço para o novo', 'Abrir mão de algo para caber o que você quer.', 'paid', null)
)
insert into public.track_days (track_id, day_number, title, summary, access_tier, is_published, publish_at)
select t.id, d.day_number, d.title, d.summary, d.access_tier, true,
       case when d.publish_in_days is null then null else now() + make_interval(days => d.publish_in_days) end
from dias d
join public.tracks t on t.stage = d.stage
on conflict (track_id, day_number) do update
  set title = excluded.title,
      summary = excluded.summary,
      access_tier = excluded.access_tier,
      is_published = excluded.is_published,
      publish_at = excluded.publish_at;

-- -----------------------------------------------------------------------------
-- Conteúdo dos dias (pergunta, atividade, áudio)
-- -----------------------------------------------------------------------------
with conteudo (stage, day_number, question, activity_title, activity_instructions, activity_minutes) as (
  values
    ('reconhecer'::public.romper_stage, 1,
     'Se a sua vida hoje fosse uma estação do ano, qual seria, e por quê?',
     'Carta para o agora',
     'Escreva três frases começando com "Hoje eu…". Sem corrigir e sem explicar. Só registre o que é verdade neste momento.',
     5),
    ('reconhecer', 2,
     'O que você tem carregado que não é seu?',
     'Mochila imaginária',
     'Liste cinco coisas que você carrega (tarefas, cobranças, sentimentos). Marque com um círculo as que você escolheu carregar e com um X as que colocaram em você.',
     8),
    ('reconhecer', 3,
     'Qual frase sobre você mesma você mais repete quando erra?',
     'De quem é essa voz?',
     'Escreva a frase. Ao lado, anote quem você ouviu dizer algo parecido pela primeira vez. Depois reescreva a frase como diria para uma amiga querida.',
     7),
    ('reconhecer', 4,
     'Qual situação parece se repetir na sua vida, mesmo com pessoas diferentes?',
     'Linha do tempo do padrão',
     'Desenhe uma linha com três momentos em que essa situação aconteceu. Para cada um, anote o que você sentiu e o que fez em seguida.',
     10),
    ('reconhecer', 5,
     'Onde o seu corpo guarda o que você não diz?',
     'Escaneamento gentil',
     'Sente-se com os pés no chão. Percorra o corpo da cabeça aos pés por três minutos. Anote onde sentiu tensão e que emoção poderia morar ali.',
     6),
    ('reconhecer', 6,
     'Em qual papel você mais se perde de si?',
     'Mapa dos papéis',
     'Escreva os papéis que você exerce. Ao lado de cada um, dê uma nota de 0 a 10 para quanto de você cabe nele.',
     8),
    ('reconhecer', 7,
     'O que você deixou de fazer por medo esta semana?',
     'O preço do sim',
     'Lembre um "sim" recente que era um "não". Escreva o que você ganhou e o que custou para você.',
     7),
    ('reconhecer', 8,
     'Qual foi a coisa mais difícil que você já atravessou?',
     'Prova de força',
     'Escreva como você atravessou aquele momento: quem ajudou, o que você fez e que qualidade sua apareceu ali.',
     9),
    ('reconhecer', 9,
     'Se ninguém fosse julgar, o que você faria diferente amanhã?',
     'Desejo sem filtro',
     'Escreva dez desejos em dois minutos, sem parar. Depois sublinhe o que é seu e risque o que é expectativa dos outros.',
     8),
    ('reconhecer', 10,
     'O que você reconheceu nestes dias e não quer mais esquecer?',
     'Carta para o recomeço',
     'Escreva uma carta curta para você daqui a um mês contando o que ficou claro nesta trilha.',
     10),
    ('romper', 1,
     'Que pequeno "não" você poderia dizer esta semana?',
     'Ensaio do limite',
     'Escreva o "não" em uma frase simples e gentil. Leia em voz alta três vezes. Escolha quando vai dizê-lo.',
     6),
    ('romper', 2,
     'Por qual escolha sua você ainda se culpa?',
     'Julgamento justo',
     'Escreva a escolha. Liste o que você sabia e o que podia na época. Termine com uma frase de compreensão para aquela versão sua.',
     8),
    ('romper', 3,
     'O que você poderia soltar para ter mais espaço para você?',
     'Uma coisa a menos',
     'Escolha uma tarefa, compromisso ou objeto que pode sair da sua semana. Faça o primeiro passo para tirá-lo ainda hoje.',
     7)
),
numerados as (
  select c.*, t.id as track_id,
         row_number() over (order by t.position, c.day_number) as indice
  from conteudo c join public.tracks t on t.stage = c.stage
)
insert into public.day_contents (track_day_id, audio_path, audio_duration_seconds, reflection_question,
                                 activity_title, activity_instructions, activity_minutes)
select d.id,
       format('seed/%s-dia-%s.mp3', n.stage, lpad(n.day_number::text, 2, '0')),
       (array[20, 30, 40])[((n.indice - 1) % 3) + 1],
       n.question, n.activity_title, n.activity_instructions, n.activity_minutes
from numerados n
join public.track_days d on d.track_id = n.track_id and d.day_number = n.day_number
on conflict (track_day_id) do update
  set audio_path = excluded.audio_path,
      audio_duration_seconds = excluded.audio_duration_seconds,
      reflection_question = excluded.reflection_question,
      activity_title = excluded.activity_title,
      activity_instructions = excluded.activity_instructions,
      activity_minutes = excluded.activity_minutes;

-- -----------------------------------------------------------------------------
-- Avaliação inicial: 12 perguntas (3 por etapa). Escala 1–5: 5 = etapa bem
-- desenvolvida, exceto nas invertidas (5 = etapa pouco desenvolvida).
-- IDs fixos para o upsert ser idempotente.
-- -----------------------------------------------------------------------------
insert into public.assessment_questions (id, stage, prompt, position, weight, reverse_scored, is_active)
values
  ('a0000000-0000-4000-8000-000000000001', 'reconhecer', 'Consigo perceber com clareza o que estou sentindo no dia a dia.', 1, 1, false, true),
  ('a0000000-0000-4000-8000-000000000002', 'reconhecer', 'Sei identificar os padrões que se repetem na minha vida.', 2, 1, false, true),
  ('a0000000-0000-4000-8000-000000000003', 'reconhecer', 'Costumo ignorar os sinais de cansaço do meu corpo.', 3, 1, true, true),
  ('a0000000-0000-4000-8000-000000000004', 'romper', 'Consigo dizer não sem me sentir culpada por dias.', 4, 1, false, true),
  ('a0000000-0000-4000-8000-000000000005', 'romper', 'Já deixei para trás relações ou hábitos que me faziam mal.', 5, 1, false, true),
  ('a0000000-0000-4000-8000-000000000006', 'romper', 'Continuo em situações que me machucam por medo da mudança.', 6, 1, true, true),
  ('a0000000-0000-4000-8000-000000000007', 'mudar_relacao', 'Falo comigo mesma com gentileza quando erro.', 7, 1, false, true),
  ('a0000000-0000-4000-8000-000000000008', 'mudar_relacao', 'Consigo pedir o que preciso nas minhas relações.', 8, 1, false, true),
  ('a0000000-0000-4000-8000-000000000009', 'mudar_relacao', 'Ainda me cobro de um jeito que não cobraria de ninguém.', 9, 1, true, true),
  ('a0000000-0000-4000-8000-000000000010', 'partir_acao', 'Transformo o que decido em pequenas ações concretas.', 10, 1, false, true),
  ('a0000000-0000-4000-8000-000000000011', 'partir_acao', 'Tenho clareza do próximo passo que quero dar.', 11, 1, false, true),
  ('a0000000-0000-4000-8000-000000000012', 'partir_acao', 'Adio o que é importante para mim até "o momento certo".', 12, 1, true, true)
on conflict (id) do update
  set stage = excluded.stage,
      prompt = excluded.prompt,
      position = excluded.position,
      weight = excluded.weight,
      reverse_scored = excluded.reverse_scored,
      is_active = excluded.is_active;

-- -----------------------------------------------------------------------------
-- Convite de desenvolvimento
-- -----------------------------------------------------------------------------
insert into public.invite_codes (code, description, grant_days, max_uses, is_active)
values ('DEV-2026', 'Convite de desenvolvimento (seed)', 30, null, true)
on conflict (code) do update
  set description = excluded.description,
      grant_days = excluded.grant_days,
      is_active = excluded.is_active;
