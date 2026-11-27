# PRD — Romper por Dentro

| | |
|---|---|
| **Produto** | Romper por Dentro: PWA de evolução pessoal contínua |
| **Versão do documento** | 1.0, 27/11/2026 |
| **Marco** | PWA pronto para vendas em **31/12/2026** |
| **Documentos relacionados** | `SPECS.md` (regras RN-xx e pendências P-xx) · `ARCHITECTURE.md` (como funciona) · `TASKS.md` (sprints, Etapa 4) |

---

## 1. Resumo

O evento ROMPER provoca uma virada. O difícil é **sustentar essa virada no dia a dia**, depois que o evento acaba. O Romper por Dentro leva o **Método ROMPER** para uma prática diária curta, de 10 a 15 minutos, no celular. Cada dia tem um áudio de reflexão, uma pergunta de autoconhecimento e uma atividade prática. Tudo fica registrado num diário privado e num painel de evolução que mostra o progresso.

A prática é organizada em **4 trilhas progressivas**: Reconhecer → Romper → Mudar a Relação → Partir para a Ação. A entrada é por uma avaliação inicial que recomenda a trilha certa para cada mulher.

**Modelo:** os 7 primeiros dias são grátis, sem cartão. Depois disso, assinatura mensal via PIX Automático ou cartão.

---

## 2. Problema e oportunidade

| Problema | Consequência | Como o produto responde |
|---|---|---|
| O efeito do evento se dilui em poucas semanas | A participante volta ao padrão anterior | Uma prática diária curta, com uma ação principal por tela |
| Conteúdo de desenvolvimento pessoal é longo e genérico | Abandono; sensação de "não é pra mim" | Avaliação inicial → trilha recomendada; áudios de 2–4 min |
| Não dá para ver o próprio progresso | Desmotivação | Painel com dias de consistência, vitórias, ações e confiança para agir (0–10) |
| Medo de expor o que escreve | Respostas superficiais | Diário **privado de verdade**: nem a equipe consegue ler (RN-12) |

**Oportunidade:** a base de participantes do evento já conhece o método e tem relação com a marca. Isso permite um canal de aquisição de baixo custo (convite pós-evento, RN-03) e receita recorrente.

---

## 3. Público

**Persona principal: a participante do ROMPER**
- Mulher adulta que viveu o evento e quer continuar o processo.
- Usa o celular como dispositivo principal, tem pouco tempo livre e pratica em momentos curtos (manhã, deslocamento, antes de dormir).
- Precisa de acolhimento, privacidade e de perceber o próprio avanço.
- Resiste a cobrança agressiva, linguagem genérica e a ter que expor sua intimidade.

**Persona secundária: indicada por uma participante**
- Ainda não conhece o método. Chega pela recomendação, e a avaliação inicial é o primeiro contato dela com o ROMPER.

**Persona operacional: a administradora**
- Cadastra áudios, perguntas, atividades e as perguntas da avaliação; agenda liberações; define o que é grátis; gera convites.
- **Não programa**: tudo isso precisa ser possível pelo painel admin.

---

## 4. Proposta de valor e princípios de experiência

> **"Dez minutos por dia para continuar rompendo, no seu ritmo e com total privacidade."**

1. **Uma ação principal por tela.** Respiro visual, sem sobrecarga.
2. **Acolher, não cobrar.** Sem "você está atrasada". Quem some volta de onde parou. Os lembretes são gentis e têm limite de frequência.
3. **O ritmo recomendado é sugestão, não trava.** Ela pode fazer mais de um dia, e o app recomenda um por vez (RN-05).
4. **Privacidade como parte do produto.** Diário inacessível à equipe, exclusão de conta pelo próprio app, consentimento claro.
5. **Progresso visível.** Cada dia concluído aparece no painel de evolução.

**Direção visual:** acolhedora, feminina e sofisticada. Títulos com serifa elegante e texto em sem serifa limpa. Paleta terrosa: bege claro, nude, verde-oliva e terracota. Navegação inferior: **Hoje · Trilhas · Diário · Evolução** (tokens na Etapa 3).

---

## 5. Objetivos e métricas

**North Star:** *dias de jornada concluídos por usuária ativa por semana.* Ela mede se a prática está virando hábito, que é a promessa central do produto.

| Métrica | Definição | Meta inicial (hipótese, validar no beta) |
|---|---|---|
| Ativação | % de cadastros que concluem o Dia 1 em até 48 h | ≥ 60% |
| Conclusão do período grátis | % que concluem os 7 dias grátis | ≥ 35% |
| Conversão grátis → pago | % das que atingem o paywall e assinam em até 7 dias | ≥ 15% |
| Hábito | média de dias concluídos por semana entre ativas | ≥ 4 |
| Retenção paga | % de assinantes ativas no 2º mês | ≥ 70% |
| Inadimplência | % de cobranças vencidas há mais de 3 dias | ≤ 8% |
| Confiança para agir | variação média (0–10) entre a avaliação inicial e 30 dias depois | positiva |

**Indicadores de alerta:** ritmo acelerado demais (muitos dias concluídos no mesmo dia seguidos de cancelamento, ver P7); pedidos de exclusão por mês; reclamações de privacidade.

**Medição:** primeiro por consultas agregadas no banco, sem ferramenta de analytics de terceiros que receba conteúdo pessoal. Qualquer ferramenta externa depende de consentimento (`consents`).

---

## 6. Escopo do MVP (31/12/2026)

Cada épico lista histórias no formato *como… quero… para…* e critérios de aceite. As regras detalhadas estão no `SPECS.md`.

### E1 · Conta, perfil e LGPD
- *Como nova usuária, quero criar minha conta e aceitar os termos de forma clara, para começar com segurança.*
- *Como usuária, quero excluir minha conta e meus dados pelo app, para ter controle sobre o que é meu.*
- **Aceite:**
  - o cadastro registra a versão dos termos e da política aceita;
  - ela consegue alterar nome e fuso;
  - a exclusão fica agendada com 7 dias para desistir, a cobrança é cancelada e, depois da carência, os dados pessoais são apagados (RN-12).

### E2 · Avaliação inicial
- *Como nova usuária, quero responder algumas perguntas e receber a trilha indicada para o meu momento.*
- **Aceite:**
  - as perguntas vêm do painel admin;
  - escala de 1 a 5;
  - todas as perguntas ativas são obrigatórias;
  - mostra a trilha recomendada com uma explicação curta;
  - ela pode começar por uma trilha anterior à recomendada;
  - registra a confiança inicial (0–10) (RN-08).

### E3 · Jornada diária ("Hoje")
- *Como usuária, quero abrir o app e saber exatamente o que fazer hoje.*
- *Como usuária, quero ouvir o áudio com a tela bloqueada e controlar pela tela de bloqueio.*
- **Aceite:**
  - a tela mostra um estado claro (disponível, em breve, paywall, avaliação pendente, jornada concluída);
  - o player tem play/pause, ±15 s, barra de progresso e controles na tela de bloqueio (Media Session);
  - o dia é concluído com áudio ≥ 80% + pergunta respondida + atividade feita;
  - ao concluir, celebra e mostra a sugestão "um dia por vez" (RN-04, RN-05).

### E4 · Trilhas e acesso grátis/pago
- *Como usuária, quero ver o mapa da minha trilha e o que vem pela frente.*
- *Como usuária no fim do período grátis, quero entender o que ganho ao assinar.*
- **Aceite:**
  - mapa com 4 trilhas de 21 dias (dias concluídos, atual e bloqueados);
  - 7 dias grátis;
  - paywall com plano e convite;
  - o acesso pago só começa depois que o pagamento é confirmado pelo webhook;
  - quem cancela mantém o acesso até o fim do período pago (RN-01, RN-02, RN-07).

### E5 · Diário privado
- *Como usuária, quero escrever livremente e reler minhas respostas, mesmo sem internet.*
- **Aceite:**
  - entradas livres, vitórias, ações e respostas do dia num só lugar;
  - funciona offline e sincroniza sem duplicar;
  - nenhuma pessoa da equipe consegue ler (RN-10, RN-12).

### E6 · Painel de evolução
- *Como usuária, quero ver que estou evoluindo.*
- **Aceite:**
  - dias de consistência (atual e recorde), total de dias, dias ativos por semana, vitórias, ações e confiança para agir (inicial × atual);
  - check-in de confiança a qualquer momento.

### E7 · Notificações push
- *Como usuária, quero um lembrete gentil no horário que eu escolher.*
- **Aceite:**
  - pedido de permissão só depois de ela ter valor (depois do 1º dia);
  - horário configurável;
  - no máximo 1 lembrete por tipo por dia;
  - instruções de instalação no iPhone;
  - regras finais a definir (P3, RN-11).

### E8 · Painel administrativo sem código
- *Como administradora, quero cadastrar e agendar o conteúdo sem depender de quem programa.*
- **Aceite:**
  - CRUD de trilhas, dias, perguntas e atividades;
  - upload de áudio;
  - grátis/pago por dia;
  - publicação e agendamento;
  - perguntas da avaliação;
  - regras em `app_settings`;
  - convites e cortesias;
  - preço do plano;
  - sem nenhum acesso a diário ou respostas individuais.

### Prioridade (MoSCoW) para 31/12

| Must | Should | Could | Won't (v1) |
|---|---|---|---|
| E1, E2, E3, E4, E5, E8 (conteúdo + áudio + agendamento) | E6 completo, E7 lembrete diário | Celebrações animadas, check-in semanal de confiança | Plano anual, exportação de dados, app nativo, comunidade |

---

## 7. Jornada da usuária (primeira semana)

| Momento | O que acontece | Regra |
|---|---|---|
| D0 · Convite | Recebe o link pós-evento, cria a conta, aceita os termos e usa o código do evento | RN-03, RN-12 |
| D0 · Avaliação | Responde às perguntas e recebe "Sua trilha: Reconhecer", com a confiança inicial registrada | RN-08 |
| D0 · Dia 1 | Ouve o áudio (3 min), responde à pergunta e faz a atividade (8 min). Recebe a celebração e o convite para ativar lembretes | RN-04, RN-11 |
| D1–D6 | Lembrete no horário escolhido; dias 2 a 7. Se fizer dois no mesmo dia, vê a sugestão "um por vez" | RN-05 |
| D6 | O painel mostra 7 dias de consistência e a primeira vitória registrada | E6 |
| Dia 8 | Paywall acolhedor: o que vem pela frente, preço e checkout | RN-01, RN-09 |
| Pagamento | Pix Automático ou cartão no checkout do Asaas; ao voltar, o dia 8 já está liberado | RN-09 |

---

## 8. Requisitos não funcionais

| Área | Requisito |
|---|---|
| **Plataformas** | iOS Safari 16.4+ (push só com o app instalado), Android Chrome, desktop recente; mobile-first |
| **Performance** | "Hoje" interativo em ≤ 2,5 s em 4G (LCP); JS inicial ≤ 200 KB gzip; admin carregado só quando acessado |
| **Offline** | "Hoje" com o áudio do dia; diário com fila e sincronização; no máximo 3 áudios em cache (RN-10) |
| **Acessibilidade** | WCAG 2.2 AA: contraste da paleta terrosa validado, alvos de toque ≥ 44 px, legendas/transcrição dos áudios como meta pós-MVP |
| **Segurança** | RLS em 100% das tabelas; segredos só nas Edge Functions; webhook autenticado e idempotente; nenhum dado de cartão no app |
| **Privacidade (LGPD)** | Consentimento versionado; minimização (CPF só no Asaas, payloads expurgados em 90 dias); exclusão pelo app; retenção fiscal anonimizada |
| **Confiabilidade** | Regras críticas cobertas por testes automatizados (57 cenários hoje); webhook com retry por até 7 dias |
| **Operação** | Todo o conteúdo e as regras ajustáveis pelo admin, sem deploy |

---

## 9. Monetização

- **Plano mensal** com valor a definir (P1), cobrado por **Pix Automático ou cartão** no checkout do Asaas.
- **7 dias grátis sem cartão.** O paywall aparece no 8º dia da jornada, não por data no calendário.
- **Convite do evento:** N dias de acesso pago como cortesia de boas-vindas.
- **Tolerância de 3 dias** para pagamento atrasado; lembretes antes do vencimento e no atraso.
- **Plano anual** fica para depois do lançamento, com preço próprio (o Asaas não aceita desconto junto com Pix Automático).

---

## 10. Lançamento e marcos

| Data | Marco | Critério de saída |
|---|---|---|
| 03/12 | **S1 · Base** | Projeto Vite/PWA, Supabase com as migrations aplicadas, tokens visuais, login e "Hoje" com conteúdo fictício |
| 10/12 | **S2 · Jornada** | Avaliação, player, pergunta, atividade, diário (com offline) e mapa das trilhas |
| 15/12 | **Beta fechado** | ~20 participantes do ROMPER usando com convite (P6) |
| 17/12 | **S3 · Pagamento** | Checkout Asaas + webhook + paywall testados no sandbox e com 1 pagamento real |
| 24/12 | **S4 · Admin + evolução + push** | Administradora cadastra conteúdo sozinha; painel e lembrete diário |
| 31/12 | **S5 · Lançamento** | Correções do beta, textos legais publicados, conteúdo dos 7 dias grátis + 3 semanas cadastrado (P5) |

O detalhamento das tarefas fica no `TASKS.md` (Etapa 4).

---

## 11. Riscos

| Risco | Prob. | Impacto | Mitigação |
|---|---|---|---|
| Prazo de 5 semanas com o Natal no meio | Alta | Alto | MoSCoW acima; regras já modeladas e testadas; beta no meio do caminho |
| Conteúdo (áudios) não pronto | Média | Alto | `planned_days` + "em breve"; meta mínima de 7 + 21 dias; acompanhamento semanal |
| Push no iOS exige instalar o app | Alta | Médio | Tela guiada de instalação; e-mail como alternativa quando o provedor for definido |
| Muitos dias feitos de uma vez seguidos de cancelamento | Média | Médio | Monitorar no beta; teto diário configurável (P7) |
| Comportamento do webhook ou do Pix Automático diferente do previsto | Média | Alto | Testes no sandbox na S3; retry e mapeamento centralizados no banco |
| Cópia dos áudios | Média | Baixo | Risco aceito até o app nativo; URL assinada e bucket privado |
| Textos legais atrasarem | Média | Alto | Versão do consentimento já preparada (`current_terms_version`); bloqueia o lançamento, não o desenvolvimento |

---

## 12. Fora do escopo e próximos passos

App nativo (com DRM de áudio) · plano anual · exportação dos dados (portabilidade) · gráficos avançados · comunidade · login por WhatsApp/SMS · testes A/B de paywall · transcrição dos áudios · métricas agregadas no painel admin.

---

## 13. Decisões pendentes

Ver `SPECS.md §4` (P1–P7 e P9 em aberto; P8, P10 e P11 resolvidas em 27/11). As que mais afetam o PRD: **preço (P1)**, **login, push e e-mail (P3)**, **textos legais (P4)**, **volume de conteúdo (P5)** e **beta (P6)**.
