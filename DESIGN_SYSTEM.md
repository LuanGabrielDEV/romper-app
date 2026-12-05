# DESIGN_SYSTEM — Romper por Dentro

> **Etapa 3** · linguagem visual e regras por tela, prontas para a Sprint 1 (03/12).
> Tokens: `src/styles/design-tokens.css` · Tailwind v4: `src/styles/tailwind.css` · Amostra renderizada: `docs/design/amostra-etapa3.png`.
> Regras de negócio citadas como **RN-xx** (`SPECS.md`). Estados e RPCs como em `ARCHITECTURE.md`.

**Referência de marca:** o site de vendas do evento, [A Coragem para Romper e Recomeçar](https://acoragempararomper.vercel.app/), inspecionado em 27/11/2026 com Playwright (estilos computados + capturas no celular e no desktop). Os valores medidos estão marcados com `[SITE]` nos tokens.

![Amostra dos tokens aplicados: Player imersivo, Hoje, Evolução, Trilhas e Diário](docs/design/amostra-etapa3.png)

> **Revisão 1 (27/11/2026):** a primeira versão seguia o site ao pé da letra (muito creme, linhas finas, arco em toda tela) e ficou pouco moderna para um app diário. A direção passou a ser **editorial moderno em blocos tonais**, a partir dos mockups de referência do produto. A paleta e as fontes do site continuam; muda a forma de usá-las.

---

## 1. Direção estética: editorial moderno em blocos tonais

Do site vêm a **paleta terrosa** e o **par tipográfico** (serifa elegante + sans limpa). Dos mockups do produto vem a **forma**: cards em blocos de cor, cantos generosos, rótulos curtos em caixa-alta, números grandes em serifa e uma tela de áudio imersiva. O resultado é calmo e atual. Cada bloco de cor tem um papel fixo, e a usuária aprende o app pela cor.

| Atributo | Regra |
|---|---|
| Fundo | `canvas` (#F6F1EA), um tom abaixo dos cards claros, que se destacam com sombra muito leve |
| Estrutura | **Cards** de 24 px de raio, sem borda; o agrupamento vem da cor e do espaço |
| Hierarquia | Rótulo `eyebrow` (caixa-alta, 12 px, bold) → título serifado → conteúdo |
| Progresso | **Oliva** em tudo o que mostra avanço: anel, pontos, barra da semana, slider, item ativo da barra inferior |
| Ação de compromisso | **Pílula terracota** ("Salvar minha resposta", "Continuar minha jornada"). Uma por tela |
| Imersão | O áudio abre em tela cheia **cacau** com anéis concêntricos e o monograma "R" |
| Marca do evento | O **arco** do site fica para os momentos de marca: boas-vindas, paywall, celebração |

### Papéis fixos dos blocos tonais

| Utilidade | Cor | Papel | Onde |
|---|---|---|---|
| `tone-card` | branco quente | informação e status | progresso da trilha, gráficos, confiança, entradas do diário |
| `tone-olive` | oliva | **ouvir / avançar** | card do áudio do dia, trilha 4, botão de criar (FAB) |
| `tone-sand` | areia | **refletir** | pergunta do dia, vitórias, trilha 1, respostas no diário |
| `tone-clay` | argila | **agir** | atividade prática, ações, trilha 2 |
| `tone-terra` | marrom quente | trilha 3 | — |
| `tone-cocoa` | gradiente cacau | **imersão** | player em tela cheia, notificação do dia |

Cada `tone-*` define o fundo **e** ajusta o texto, o rótulo, o texto secundário, o progresso e o foco dentro dele. Por isso o contraste é garantido sem que a tela precise pensar nisso (§2.2).

### Elementos visuais (use, não invente outros)

1. **Rótulo em caixa-alta:** `eyebrow`. "ÁUDIO DO DIA · 3 MIN", "PERGUNTA DO DIA", "TRILHA RECONHECER · DIA 12".
2. **Número serifado grande:** `font-display text-4xl tabular-nums` para métricas ("18 dias", "32").
3. **Onda sonora:** 26–40 barras arredondadas; tocadas em creme, restantes em creme a 35%.
4. **Anel de progresso:** arco oliva sobre trilho areia, com o percentual escrito no centro.
5. **Pontos de sequência:** 7 pontos (últimos 7 dias), oliva quando feito e areia quando não.
6. **Anéis concêntricos + monograma "R":** só no player imersivo e no ícone do app.
7. **Arco do site:** só em boas-vindas, paywall e celebração (no máximo 1 por tela).

### Não fazer
- Borda em card (só a cor e a sombra leve separam).
- Mais de 4 cards tonais coloridos na mesma tela visível; misture com `tone-card`.
- Texto creme com transparência sobre cor (reprova no contraste); dentro de `tone-*` escuro, tudo é creme pleno.
- Gradientes fora de `tone-cocoa` e `bg-aurora`, sombras escuras, preto ou branco puros.
- Itálico de destaque no dia a dia: o `.accent` fica para boas-vindas, paywall e celebração.
- Cor como único sinal de estado: sempre com texto ("12 de 21", "Abre ao concluir Reconhecer").
- Marquee, carrossel automático, contadores animados em loop.

---

## 2. Fundamentos

### 2.1 Arquitetura dos tokens

```
1. Primitivos   --p-terracota-500, --p-areia-100 ...     → só design-tokens.css
2. Semânticos   --surface-canvas, --text-muted, --state-done-bg ...
3. Componentes  --c-button-height, --c-player-fill, --c-nav-fg-active ...
        ↓  (só referências)
Tailwind @theme inline   --color-canvas: var(--surface-canvas) → classe bg-canvas
```

- **Componentes e telas usam só classes Tailwind ou tokens semânticos/de componente.** Nunca um primitivo, nunca um hex.
- **Nenhum token tem nome igual a uma variável do tema do Tailwind.** Por isso o tamanho é `--font-size-md` no CSS e `text-md` na classe, e o raio é `--corner-lg` no CSS e `rounded-lg` na classe. Isso evita a auto-referência (`--x: var(--x)`) que o Tailwind geraria. Verificado na compilação.
- A paleta, as sombras, os raios e as fontes padrão do Tailwind são **zerados**: `bg-red-500`, `shadow-lg`, `font-sans` não existem. Exceção: `rounded-full` é fixo no Tailwind e equivale a `rounded-pill`; prefira `rounded-pill`.

**Instalação na Sprint 1:**

```bash
npm i tailwindcss@4.3.5 @tailwindcss/vite@4.3.5   # feito na S1-03
npm i @fontsource/libre-caslon-text @fontsource-variable/figtree lucide-react
```

```ts
// vite.config.ts
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({ plugins: [react(), tailwindcss(), VitePWA({ strategies: 'injectManifest', /* ... */ })] });

// src/main.tsx
import '@fontsource/libre-caslon-text/400.css';
import '@fontsource/libre-caslon-text/400-italic.css';
import '@fontsource-variable/figtree';
import './styles/tailwind.css';
```

**Manifest do PWA:** `background_color: #F6F1EA` e `theme_color: #F6F1EA` (= `--surface-canvas` da Revisão 1; barra de status no mesmo tom do fundo). Ícone: monograma "R" do logo em terracota sobre creme (arte final com a marca).

### 2.2 Cor (60 · 30 · 10)

| Proporção | Papel | Classes | Valor |
|---|---|---|---|
| 60% | Fundo e cards claros | `bg-canvas`, `tone-card` | areia · branco quente |
| 30% | Blocos tonais e texto | `tone-sand`, `tone-clay`, `tone-olive` · `text-ink`, `text-body`, `text-muted` | areia · argila · oliva · cacau |
| 10% | Progresso e ação | `bg-progress`/`stroke-progress` (oliva), `bg-action` (terracota) | oliva · terracota |

**Significado fixo de cada família de cor:**

| Cor | Significa | Exemplos |
|---|---|---|
| **Terracota** | Compromisso | Pílula de ação principal, dia de hoje na linha do tempo, links, foco |
| **Oliva** | Avanço, escuta, segurança | Progresso (anel, pontos, slider, barra da semana), card do áudio, item ativo da barra inferior, dia concluído, privacidade |
| **Ocre** | Espera, contexto | "Em breve", "abre amanhã", rótulos em itálico, offline |
| **Tijolo** | Irreversível ou erro | Excluir conta, falha que exige ação |
| **Cacau claro** | Ainda não disponível | Dias bloqueados, desabilitado |

**Contrastes validados** (WCAG 2.2, texto normal ≥ 4,5 · texto grande e UI ≥ 3):

| Texto sobre fundo | Contraste | Uso |
|---|---|---|
| `ink` sobre `canvas` / `sunken` | 14,8 / 13,3 | títulos |
| `body` sobre `canvas` / `sunken` | 8,4 / 7,5 | leitura |
| `muted` sobre `canvas` / `sunken` / fim da aurora | 6,1 / 5,5 / 4,7 | apoio |
| `highlight` (terracota) sobre `canvas` / `sunken` | 5,8 / 5,2 | links, destaques |
| `on-action` sobre `action` | 5,8 (7,9 no hover) | botão principal |
| `on-inverse` / `on-inverse-accent` sobre `inverse` | 7,6 / 5,9 | banda oliva |
| `kicker` sobre `canvas` / `sunken` | 5,4 / 4,8 | rótulo em itálico |
| `done` / `today` / `waiting` / `error` sobre o próprio `-soft` | 6,9 / 7,1 / 6,8 / 6,2 | estados |
| borda `control` sobre `canvas` | 3,1 | inputs, botão secundário |
| creme sobre `olive` / `terra` / `cocoa` (topo → base) | 5,5 / 5,5 / 5,5 → 11+ | todo texto dentro dos blocos escuros |
| `ink` / `body` sobre `clay` | 9,8 / 5,6 | texto na argila |
| `eyebrow` sobre `tone-card` / `sand` | 6,3 / 5,1 | rótulos |
| `progress` (oliva) sobre `tone-card` | 5,7 | anel, pontos, slider, barra atual |

**Armadilhas medidas, já tratadas nos tokens:**
- O cacau `#7A6A60` reprova sobre linho (4,37). Por isso `text-muted` usa `#6B5B51`.
- Terracota sobre o tile nude dá 4,43: **não** escreva texto terracota em `bg-tile`. O ícone pode, porque exige só 3:1.
- No fim do gradiente aurora, o ocre (4,18) e a terracota (4,48) reprovam. Dentro de `bg-aurora`, `kicker` e `.accent` **escurecem sozinhos** por escopo de variável.
- `hairline` (1,6) é decorativa. Nunca use como borda de campo: use `border-control`.
- O cinza de apoio sobre **argila** dá 4,04: dentro de `tone-clay`, `text-muted` e `eyebrow` sobem sozinhos para o tom de leitura (5,6).
- Creme a 80% sobre **oliva** dá 4,06: dentro de `tone-olive`/`terra`/`cocoa`, todo texto é creme pleno, e a hierarquia vem do tamanho.
- Barras de outras semanas (argila) e trilhos (areia) têm contraste baixo de propósito: são decorativos. O valor sempre aparece em texto (ou em `<table class="sr-only">`), e o dado principal (semana atual, arco do anel) está em oliva, a 5,7.
- **Auditoria automática:** o teste de acessibilidade de cada tela mede a cor computada de cada texto contra o fundo real, inclusive os extremos dos gradientes (script usado na Revisão 1, levado para `tests/e2e/contrast.spec.ts` na S1-10).

**Para revalidar um hex que a marca mudar:**

```bash
python3 -c "
def l(h):
  h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
  c=[x/12.92 if x<=0.03928 else ((x+0.055)/1.055)**2.4 for x in c]
  return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]
a,b='#9C4A2C','#FBF8F3'; print(round((max(l(a),l(b))+.05)/(min(l(a),l(b))+.05),2))"
```

### 2.3 Tipografia

**Par:** *Libre Caslon Text* (títulos, pergunta do dia, números de destaque) + *Figtree* (leitura e interface), as mesmas fontes do site. Auto-hospedadas para funcionar offline.

| Classe | Mobile → tablet | Fonte | Uso |
|---|---|---|---|
| `text-4xl` | 40 → 60 | serif | celebração de fim de trilha, número da sequência |
| `text-3xl` | 32 → 40 | serif | título de tela ("Hoje, *um passo*...") |
| `text-2xl` | 26 → 30 | serif | **pergunta do dia**, título de seção |
| `text-xl` | 22 → 24 | serif | título de card (nome do áudio, da trilha) |
| `text-lg` | 20 | serif ou sans 700 | título de item de lista, linha da linha do tempo |
| `text-md` | 18 (leading 1,7) | sans | **leitura**: instruções da atividade, diário, botão principal |
| `text-base` | 16 | sans | interface, botão secundário |
| `text-sm` | 14 | sans | rótulos, meta, legenda de campo |
| `text-xs` | 13 | sans | tempo do player, rótulos da barra inferior |
| `eyebrow` | 12 · bold · caixa-alta · +0,08em | sans | rótulo acima do título ("PERGUNTA DO DIA") |

**Regras:**
- **Títulos serifados sempre em peso regular** (como no site). Hierarquia vem do tamanho, não do negrito.
- Sans em **700** só em botões, rótulos de campo e item ativo. Em **500**, raramente, para dar ênfase em linha.
- Rótulo padrão do app = `eyebrow`. O `kicker` (itálico ocre do site) e o `.accent` ficam para boas-vindas, paywall e celebração.
- Itálico: só nesses momentos de marca e em citação. Nunca em parágrafo.
- Números de métrica: `font-display tabular-nums`, grandes ("18 dias" em `text-4xl`, "32" em `text-3xl`).
- Saudação da tela Hoje: data em `text-sm text-muted` + "Bom dia, Mariana" em `text-3xl` (bom dia até 12h, boa tarde até 18h, boa noite depois, no fuso do perfil).
- Medida de leitura: `max-w-reading` (~65 caracteres).
- `text-wrap: balance` nos títulos e `pretty` nos parágrafos já estão na base.
- A escala usa `rem` e **respeita o tamanho de fonte do sistema**. Testar com 200% de zoom (WCAG 1.4.4).

### 2.4 Espaço, layout, forma, profundidade e movimento

**Espaço (base 4 px):** `1·2·3·4·5·6·8·10·12·16·20·24` → 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96 px. Use **só esses degraus**. `p-7` compila, mas é proibido na revisão.

| Situação | Valor |
|---|---|
| Margem lateral | `px-gutter` (20 px + safe area) |
| Entre blocos de uma tela | `mt-12` (48) |
| Título → conteúdo | `mt-6` (24) |
| Itens de lista | `py-4` com `divide-hairline` |
| Padding de card | `p-5` (20) |
| Entre cards | `gap-4` / `mt-4` (16) |

**Layout:**
- Coluna única `max-w-app` (480 px), centralizada no tablet e no desktop. Fora dela, `bg-sunken`.
- Ação principal na **zona do polegar**: no fim do conteúdo, largura total, `h-14`.
- Conteúdo que rola usa `pb-nav` para não ficar atrás da barra inferior.
- Topo com `pt-safe`. Telas sem barra inferior usam `pb-safe`.

**Forma:** `rounded-sm` (8) barras de gráfico e campos internos · `rounded-md` (12) tiles · `rounded-lg` (24) **cards** · `rounded-xl` (32) sheets · `rounded-pill` botões, FAB, play, pontos e chips · `rounded-arch` arco (momentos de marca). Regra de aninhamento: raio interno = raio externo − padding.

**Elevação (luz quente, nunca preta):**

| Nível | Classe | Uso |
|---|---|---|
| flat | — | padrão: hierarquia por espaço e linha |
| raised | `shadow-raised` | `tone-card` (os cards coloridos não levam sombra), botão play |
| overlay | `shadow-overlay` | sheet, popover (sombra do site) |
| modal | `shadow-modal` | diálogo de confirmação |

**Movimento:**

| Token | Duração | Uso |
|---|---|---|
| `duration-instant` | 100 ms | pressionar (`pressable` = escala 0,98) |
| `duration-fast` | 180 ms | hover, foco, troca de ícone play/pause |
| `duration-base` | 280 ms | abrir sheet, trocar estado do card |
| `duration-slow` | 520 ms | revelar a pergunta, celebração (`animate-rise`) |

- Curvas: `ease-out` para entradas, `ease-in-out` para trocas, `ease-gentle` para barras de progresso.
- Animar só `transform` e `opacity`.
- **`prefers-reduced-motion` zera tudo** (já nos tokens), inclusive `--press-scale`.
- Nada pisca nem se move sozinho por mais de 5 s.

### 2.5 Tema escuro

**Fora do MVP:** `color-scheme: light`. Prática noturna é plausível, mas dois temas dobram o QA visual num prazo de 5 semanas. Como as telas só usam tokens semânticos, o tema escuro depois é um bloco `[data-theme="noite"] { --surface-*: ...; --text-*: ... }` sem tocar em componentes. Use superfícies cacau dessaturadas (`#1E1814 → #2A221D → #362C26`), nunca `#000`.

### 2.6 Acessibilidade (checklist de toda tela)

- [ ] Alvos de toque ≥ 44 × 44 (`tap`, `h-11`, `size-11`). Botão principal 56 (`h-14`).
- [ ] Foco visível em tudo que é interativo (`focus-ring` ou outline padrão terracota). Ordem de foco = ordem visual.
- [ ] Cor nunca sozinha: estado = ícone + texto ("Concluído", "Hoje", "Em breve").
- [ ] Contraste conforme §2.2. Texto sobre foto ou gradiente só dentro de `bg-aurora`.
- [ ] `prefers-reduced-motion` e `prefers-contrast: more` respeitados (tokens já tratam).
- [ ] Safe areas: `pt-safe`, `pb-safe`, `pb-nav`, `px-gutter`.
- [ ] Zoom de 200% sem cortar conteúdo. Nada de `maximum-scale=1` no viewport.
- [ ] Rótulos reais em campos (não só placeholder); erros ligados com `aria-describedby`.
- [ ] Anúncios de status com `aria-live="polite"` (salvo, sincronizado, dia concluído).
- [ ] Fluxo em etapas (avaliação, sheets que trocam de conteúdo): ao trocar de etapa, o foco vai para o novo título (`<h1 tabIndex={-1}>`). Títulos focados por código não mostram anel (regra em `design-tokens.css`).
- [ ] Idioma `lang="pt-BR"`; ícones decorativos com `aria-hidden`.

### 2.7 Ícones

- `lucide-react`, `strokeWidth={1.75}` (`--c-icon-stroke`), tamanho 20–24 px, cor `currentColor`. O site usa o mesmo estilo de traço.
- Mapa:

| Uso | Ícone |
|---|---|
| Hoje | `Sun` |
| Trilhas | `Route` |
| Diário | `NotebookPen` |
| Evolução | `Sprout` |
| Play / Pause | `Play` / `Pause` |
| Voltar / avançar 15 s | `RotateCcw` / `RotateCw` com "15" |
| Concluído | `Check` |
| Bloqueado | `Lock` |
| Em breve | `Clock` |
| Privacidade | `ShieldCheck` |
| Offline | `CloudOff` |
| Sincronizando | `RefreshCw` |
| Vitória | `Sparkles` |
| Ação | `Footprints` |

- Ícone sem texto precisa de `aria-label` e de área de 44 px.

### 2.8 Voz e microcopy

Feminina, próxima e sem culpa. Fala **com** ela ("você"), no presente, celebra o pequeno passo e **nunca cobra**.

| Evite | Prefira |
|---|---|
| "Você está atrasada / perdeu 3 dias" | "Que bom te ver de novo. Seu próximo passo está aqui." |
| "Sequência perdida!" | "Cada dia que você volta conta." |
| "Conteúdo bloqueado" | "Este passo abre quando você chegar nele." |
| "Assine para continuar" | "Você começou. Que tal continuar?" |
| "Erro ao salvar" | "Não conseguimos salvar agora. Seu texto está guardado aqui e vamos tentar de novo." |
| "Enviar" / "OK" | "Salvar minha resposta" / "Fiz a atividade" |
| "Excluir conta" (sem contexto) | "Excluir minha conta e meus dados" + o que acontece e o prazo de 7 dias |
| "Notificações" | "Quer um lembrete gentil no seu horário?" |

**Rótulo de botão = resultado da ação.** Números por extenso só até dez em frases ("três trilhas"). Datas: "2 de dezembro". Horas: "às 4h".

---

## 3. Componentes base

Todo componente interativo cobre: **padrão · hover · foco visível · pressionado · desabilitado · carregando**, e, quando houver dados, **vazio** e **erro**.

| Componente | Anatomia e classes | Estados e regras |
|---|---|---|
| **Botão principal** | `h-14 w-full rounded-pill bg-action text-on-action font-bold text-md pressable focus-ring` | hover `bg-action-hover` · pressionado `bg-action-pressed` · carregando: spinner + texto mantido ("Salvando…") e `aria-busy` · desabilitado: evite; prefira explicar o que falta. **Uma ação principal por tela** (pílula terracota, play ou FAB oliva). |
| **Botão secundário** | `h-11 rounded-pill border border-control text-ink font-bold text-base` | hover `bg-secondary-hover`. Ações alternativas ("Tenho um código do evento"). |
| **Link de texto** | `text-link font-bold underline underline-offset-4 decoration-hairline` | hover `text-link-hover`. Área de toque com `tap` quando estiver isolado. |
| **Link com cara de botão** | `<ButtonLink to=… variant="primary|secondary">`: mesmas classes da pílula | Quando a ação principal de um estado **leva a outra tela** ("Abrir meu diário", "Começar minha avaliação"). É `<a>`: o leitor de tela anuncia "link". |
| **Botão destrutivo** | `bg-danger text-on-danger` (pílula) | Só em diálogo de confirmação, nunca na tela principal. |
| **Botão de ícone** | `tap rounded-pill grid place-items-center text-ink hover:bg-sunken` | Sempre com `aria-label`. |
| **Card tonal** | `<Card tone="card | sand | clay | olive | terra">` → `tone-* rounded-lg p-5` (+ `shadow-raised` só no `card`) | Card inteiro clicável quando leva a outra tela (`<a>`/`<button>` envolvendo, foco no card todo). Sem card dentro de card. Papéis fixos em §1. |
| **Rótulo** | `<p class="eyebrow">` | Sempre acima do título do card. Curto (≤ 4 palavras), com `·` para unir contexto ("Áudio do dia · 3 min"). |
| **Anel de progresso** | SVG 64 px, trilho `stroke-progress-track`, arco `stroke-progress` com ponta redonda, percentual no centro `text-sm font-bold tabular-nums` | `role="img"` + `aria-label="60% da trilha Reconhecer"`. Anima o arco uma vez ao entrar (`duration-slow`). |
| **Onda sonora** | barras `rounded-pill`, `gap-[3px]`; tocadas `var(--c-player-fill)`, restantes `var(--c-player-track)` | É também a barra de busca: `role="slider"` (ver Hoje). Picos gerados no upload (S4-03) ou padrão fixo por áudio. |
| **Player imersivo** | tela cheia `tone-cocoa`: rótulo → anéis (`rings`, 256 px) com monograma 96 px → título `text-3xl` → onda → tempos → ±15 (48 px, contorno creme) e play/pause (80 px, creme) → "Escrever no diário" (pílula creme a 16%) | Abre do card do áudio com transição de expansão (`06-transitions-dev`); fecha arrastando para baixo ou no botão "Fechar". Sem barra inferior. |
| **Pontos de sequência** | 7 × `size-4 rounded-pill`, feitos `bg-progress`, não feitos `bg-progress-track` | `aria-label="5 dos últimos 7 dias"`. |
| **Gráfico de barras** | `h-28`, barras `rounded-sm bg-bar`, semana atual `bg-bar-current` | Tabela `sr-only` com os valores; toque mostra o valor da semana. |
| **Bloco de número** | `tone-sand`/`tone-clay`, `eyebrow` + `font-display text-3xl tabular-nums` | Leva ao diário filtrado. |
| **Botão de criar (FAB)** | `size-14 rounded-pill tone-olive shadow-overlay`, ícone `Plus` | Só no Diário. `aria-label="Escrever no diário"`. Fica acima da barra inferior (`bottom` = nav + 16 px). |
| **Moldura em arco** | externo `rounded-arch border border-frame p-2` → interno `rounded-arch bg-aurora px-6 pt-16 pb-6` | Só em boas-vindas, paywall e celebração. 1 por tela. |
| **Tile de ícone** | `size-11 rounded-md bg-tile text-highlight grid place-items-center` | Decorativo: ícone com `aria-hidden`. |
| **Escala (radiogroup)** | `<RadioScale>`: pílulas `h-14 rounded-pill border border-control font-bold tabular-nums` · escolhida: `border-2 border-today-solid bg-today-soft text-today` + `Check` | Padrão ARIA `radiogroup`: Tab entra só na escolhida, setas mudam a escolha (com volta nas pontas), Home/End. Nome do grupo = a pergunta; pontas com sentido ("1, Discordo totalmente"). Usada na avaliação (1–5) e na confiança (0–10). |
| **Chip de filtro** | `h-11 px-4 rounded-pill border border-control text-sm` · ativo: `bg-today-soft text-today border-today-solid` | `aria-pressed`. |
| **Campo / área de texto** | `rounded-lg border border-control bg-raised p-4 text-md text-body focus-ring` · rótulo `text-sm font-bold text-ink` acima | Erro: `border-error` + mensagem `text-error text-sm` com ícone. Contador opcional `text-xs text-muted`. |
| **Barra de progresso** | trilho `h-1.5 rounded-pill bg-progress-track` (`bg-raised` sobre areia/argila) · preenchimento `bg-progress`, transição `ease-gentle` | `role="progressbar"` com `aria-valuetext`. Dentro de `tone-olive`/`terra` ajusta sozinha para creme. |
| **Indicador de etapas** | círculo `size-6`: feito `bg-done` + `Check` · atual `border-2 border-today-solid` · pendente `border border-control` | Texto ao lado de cada círculo. |
| **Faixa de aviso** | `rounded-lg p-4 text-sm` em `bg-info-soft text-info` / `bg-warning-soft text-warning` / `bg-success-soft text-success` / `bg-error-soft text-error` | Com ícone. Não bloqueia. `aria-live="polite"`. |
| **Banda oliva** | `rounded-lg bg-inverse text-on-inverse p-4`, destaque `text-on-inverse-accent font-display italic` | Privacidade e celebração. |
| **Sheet** | de baixo para cima, `rounded-t-xl bg-canvas shadow-overlay pb-safe`, véu `bg-overlay` | Fecha com arrastar, `Esc` e botão "Fechar". Foco preso dentro. O título aceita marcação (`.accent` só na celebração). |
| **Diálogo** | `rounded-xl bg-canvas shadow-modal p-6 max-w-app` | Para ações irreversíveis. Botão destrutivo + "Manter minha conta". |
| **Skeleton** | blocos `bg-sunken rounded-md` com pulso de opacidade (sem shimmer) | Some com reduced-motion. |
| **Estado vazio** | `kicker` + título `text-2xl` + 1 frase + 1 ação | Sempre convida ("Escreva a primeira página do seu diário"). |
| **Escala de confiança 0–10** | Exibição: slider oliva (trilho `bg-progress-track`, preenchimento `bg-progress`, botão 20 px branco com borda oliva) + "7/10". Registro: 11 botões `size-11 rounded-pill border border-control font-display tabular-nums` em 2 linhas · selecionado `bg-progress text-on-tone` | Registro com `role="radiogroup"` e setas do teclado; extremos rotulados "Nada confiante" / "Totalmente confiante". |

---

## 4. Telas

Estrutura comum: `px-gutter pt-safe pb-nav` · `kicker` de contexto → título `text-3xl` → conteúdo → **uma** ação principal no fim. Respiro mínimo de `mt-12` entre blocos.

### 4.1 Hoje

**Ordem vertical (status `available`)**, como no mockup de referência:
1. **Saudação:** data `text-sm text-muted` ("Quinta-feira, 29 de outubro") → "Bom dia, Mariana" `text-3xl`.
2. **Card de progresso** (`tone-card`): anel 64 px com o percentual + `eyebrow` "Trilha Reconhecer" + "Dia 12 de 21" `font-display text-xl`. Toque → Trilhas.
3. **Card do áudio** (`tone-olive`): `eyebrow` "Áudio do dia · 3 min" → título `text-2xl` → onda (prévia) + play creme de 48 px. Tocar no play começa a tocar ali mesmo; tocar no card abre o **player imersivo**. Ouviu 80% → o rótulo vira "Áudio do dia · ouvido" com `Check`.
4. **Card da pergunta** (`tone-sand`): `eyebrow` "Pergunta do dia" → pergunta `font-display text-xl`. Toque → sheet de resposta: campo com rótulo "Sua resposta · só você lê" + **"Salvar minha resposta"** (pílula terracota). Respondida → mostra as 2 primeiras linhas da resposta + "Editar".
5. **Linha da atividade** (`tone-clay`, 64 px): "Atividade prática" `font-bold` + "8 min ›". Toque → sheet com tile de ícone, título `text-xl`, instruções `text-md max-w-reading` e **"Fiz a atividade"**. Feita → `Check` + "Feita".
6. As três etapas são **independentes** (D-08) e podem ser feitas em qualquer ordem. A tela em si não tem botão terracota: a ação principal é o play, e as pílulas ficam nos sheets.
7. Ao concluir as 3: sheet de celebração (§ tabela abaixo).

**Player (card e imersivo):**
- Play/pause creme com ícone cacau (`--c-player-button-*`), troca de ícone em `duration-fast`.
- ±15 s (48 px, contorno creme, "15" dentro), com rótulos "Voltar 15 segundos" / "Avançar 15 segundos".
- **A onda é a barra de busca:** `role="slider"`, setas ±5 s, `aria-valuetext="1 minuto e 12 segundos de 3 minutos e 5 segundos"`, área de toque de 48 px de altura.
- Tempos `text-xs tabular-nums`. "Escrever no diário" abre o editor já ligado ao dia.
- Ao chegar a 80%: anúncio `aria-live` "Áudio concluído" e o rótulo do card muda.
- **Media Session:**
  - `metadata = { title: <título do dia>, artist: 'Romper por Dentro', album: <trilha>, artwork: [monograma 512 px] }`;
  - handlers `play`, `pause`, `seekbackward` (15 s), `seekforward` (15 s), `seekto`;
  - `setPositionState` a cada `timeupdate` (throttle de 1 s);
  - progresso enviado ao banco a cada ~15 s e ao pausar ou terminar (fila offline se não houver rede).
- Offline: chip `CloudOff` "Disponível offline" no card quando o áudio estiver em cache.
- **Notificação do dia** (S4-06): ícone do app (monograma em oliva) + "Seu momento de hoje está pronto" + "São só 5 minutos para você.". Abre direto no player imersivo.

**Estados de `get_today().status`:**

| Status | Visual | Título / texto | Ação principal |
|---|---|---|---|
| `available` | Layout acima | "Hoje, *um passo* de cada vez." | A próxima etapa pendente |
| `waiting_calendar` | Arco com `Clock` ocre, `bg-waiting-soft` no chip | "Seu próximo passo abre *amanhã*, às 4h." + "Enquanto isso, que tal reler o que você escreveu?" | "Abrir meu diário" (secundária vira principal) |
| `waiting_content` | Igual, com data se houver `publish_at` | "Um novo passo está *chegando*." + "Chega em 2 de dezembro." | "Rever minha trilha" |
| `paywall` | Vai para a tela **Paywall** (§4.5) dentro da aba Hoje | — | "Continuar minha jornada" |
| `needs_assessment` | Onboarding | "Vamos começar *por você*." | "Começar minha avaliação" |
| `journey_completed` | **Banda oliva** em tela cheia, `animate-rise`, número `text-4xl` | "Você *atravessou* as quatro trilhas." | "Ver minha evolução" |
| Dia concluído (após a 3ª etapa) | Sheet de celebração: arco + `kicker` "Dia 4 concluído" + título com `.accent` + sequência em `font-display` | "Mais um passo *seu*." | "Voltar para o início" |

**`pace_hint` (já concluiu um dia hoje, RN-05):** card `tone-sand` com ícone `Sprout`, logo abaixo da saudação, sem bloquear: *"Você já caminhou bastante hoje. O próximo dia está aberto, mas ele rende mais amanhã."* O card do áudio do próximo dia continua lá, com o play, e o texto abaixo dele diz "Seguir mesmo assim, se quiser". A decisão continua dela.

### 4.2 Trilhas

- Título `text-3xl` "Suas *trilhas*". Lista vertical das 4 trilhas do Método ROMPER, na ordem: **Reconhecer · Romper · Mudar a Relação · Partir para a Ação**.
- **Card de trilha: uma cor por etapa do método**, como no mockup: Reconhecer `tone-sand` · Romper `tone-clay` · Mudar a Relação `tone-terra` · Partir para a Ação `tone-olive` (tokens `--c-track-1…4-*`).
  - Conteúdo: `eyebrow` "Trilha 1" + status à direita ("12 de 21", "Abre ao concluir Reconhecer", "Concluída ✓") → nome `text-2xl` → barra de progresso.
  - A cor **não** muda com o estado: o estado está no texto e na barra. Trilha futura fica com 100% da cor e o texto "Abre ao concluir…" + `Lock`, sem esmaecer o card (esmaecer reprovaria o contraste).
  - Card inteiro clicável → detalhe da trilha.
- **Detalhe da trilha:** cabeçalho na cor da trilha (faixa `tone-*` com nome `text-3xl` e anel de progresso) + linha do tempo dos dias. Círculos `size-11` ligados por uma linha vertical `border-l border-hairline`.

| Estado do dia | Círculo | Título | Legenda | Toque |
|---|---|---|---|---|
| Concluído | `bg-done text-on-inverse` + número | `text-ink` | "Concluído" `text-done` + `Check` | Abre a revisão (áudio, sua resposta) se o acesso estiver vigente |
| Hoje | `bg-today-soft border-2 border-today-solid text-today` | `text-ink` | "Hoje" `text-today font-bold` | Vai para Hoje |
| Aguardando virada | `bg-waiting-soft text-waiting` + `Clock` | `text-muted` | "Abre amanhã, às 4h" | — |
| Em breve (não publicado) | `bg-waiting-soft text-waiting` | "Em breve" | "Chega em 2 de dezembro" | — |
| Bloqueado (ainda não chegou) | `border border-hairline text-muted` | `text-muted` | "Abre depois do dia 4" | — |
| Pago, sem acesso | igual a bloqueado + `Lock` | `text-muted` | "Parte da assinatura" | Abre o Paywall |

- **Revisitar trilha anterior** (RN-07): ação secundária no card ("Revisitar"). **Nunca** oferecer trilha posterior à recomendada.

### 4.3 Diário

- Título `text-3xl` "Seu *diário*".
- **Privacidade sempre visível:** abaixo do título, `ShieldCheck` + "Só você lê o que escreve aqui." (`text-sm text-muted`). Na primeira visita e no estado vazio, card `tone-olive` maior: "Seu diário é só seu. Nem a nossa equipe consegue ler.".
- **Filtros (chips):** Tudo · Respostas do dia · Vitórias · Ações · Livre.
- **Entrada na lista:** card (`gap-3`); respostas do dia em `tone-sand`, demais em `tone-card`.
  - `eyebrow` com data relativa + tipo ("Hoje · Resposta do dia 12", "Ontem · Vitória", "24 out · Ação");
  - primeiras 2 linhas `text-md text-body line-clamp-2`.
- **Ação principal:** **FAB oliva** "+" no canto inferior direito, acima da barra inferior (`aria-label="Escrever no diário"`). O editor é uma tela cheia simples: tipo (Livre / Vitória / Ação) em chips + título opcional + texto `text-md leading-relaxed`. Salvamento automático com indicador.
- **Sincronização (sempre visível, discreta, `aria-live`):**

| Estado | Indicador | Texto |
|---|---|---|
| Salvo | `Check` `text-success` | "Salvo" (some depois de 2 s) |
| Offline | chip `bg-warning-soft text-warning` + `CloudOff` | "Sem internet. Seu texto fica guardado aqui." |
| Na fila | `RefreshCw` girando (parado com reduced-motion) | "Enviando quando a conexão voltar" |
| Resposta do dia que não pôde ir (acesso venceu) | faixa `bg-info-soft` | "Guardamos sua resposta como entrada livre: nada se perdeu." |

- **Excluir entrada:** só livres, vitórias e ações (respostas do dia não, RN-04), com diálogo de confirmação.
- **Vazio:** `kicker` "Primeira página" → "Escreva *do seu jeito*." → "Escrever no diário".

### 4.4 Evolução

- Título `text-3xl` "Sua *evolução*".
Ordem como no mockup, em cards:
1. **Consistência** (`tone-card`): `eyebrow` → "18 dias" em `font-display text-4xl text-calm tabular-nums` → 7 pontos dos últimos 7 dias. Recorde em `text-sm text-muted` ("Seu recorde: 21"). Se a sequência for **0**: "Que bom te ver por aqui" e o número principal vira o **total** de dias concluídos ("24 dias de jornada"). **Nunca** mostrar um "0" grande.
2. **Atividades por semana** (`tone-card`): 7 barras (últimas 7 semanas), argila, semana atual em oliva, sem eixo nem grade; rótulos de semana `text-xs text-muted`; tabela `sr-only`.
3. **Vitórias** (`tone-sand`) e **Ações** (`tone-clay`) lado a lado: `eyebrow` + número `text-3xl`. Toque → diário filtrado.
4. **Confiança para agir** (`tone-card`): `eyebrow` + "7/10" à direita + slider oliva (exibição). Abaixo, "Quando começou: 3" `text-sm text-muted`. A ação principal da tela é **"Registrar como estou hoje"**, que abre um sheet com a escala 0–10 de 11 botões.
- Sem rankings, sem comparação com outras pessoas.

### 4.5 Paywall e convite

**Quando:** `get_today().status = 'paywall'` (8º dia de jornada, RN-01) ou ao tocar num dia pago sem acesso. É uma **continuação**, não um bloqueio.

1. Arco com `kicker` "Seus 7 primeiros dias" → título `text-3xl` "Você *começou*. Que tal continuar?" → texto `text-md` com o que vem pela frente (dias restantes da trilha + 3 trilhas) e a garantia: **"Seu diário e sua evolução continuam sempre seus."**
2. Resumo do que ela já fez: dias concluídos, vitórias registradas (números `font-display`).
3. Plano: lista com `divide-hairline`. "Plano mensal" + preço `font-display text-xl tabular-nums` (P1 em aberto), "Pix Automático ou cartão · cancele quando quiser".
4. **Ação principal:** "Continuar minha jornada →" leva ao sheet de CPF (rótulo: "CPF para a nota e o pagamento (fica só com o Asaas)") e depois ao checkout hospedado.
5. **Secundária:** "Tenho um código do evento", que abre um sheet com campo em caixa-alta automática, exemplo "ROMPER2026", e o botão "Usar meu código". Sucesso: banda oliva "Você ganhou *30 dias*. Bom recomeço!".
6. Rodapé `text-sm text-muted text-center`: "Precisa de um tempo? Seu diário fica aqui do jeito que você deixou." (sem botão de fechar agressivo; a barra inferior continua disponível).

**Volta do checkout:** tela "Confirmando seu pagamento…" (arco + spinner calmo) consultando `get_entitlement()` (até ~60 s). Se confirmar: celebração + "Seu próximo passo está liberado". Se o PIX ainda estiver pendente: "Assim que o pagamento cair, liberamos tudo. Pode fechar o app tranquila." + "Ver minha fatura".

**Faixas na tela Hoje (sem bloquear):**

| Situação | Faixa |
|---|---|
| `past_due` dentro da tolerância | `bg-warning-soft`: "Seu pagamento ainda não caiu. Você segue com acesso até *dia 5*." + "Ver fatura" |
| Cancelada, dentro do período | `bg-info-soft`: "Sua assinatura termina em 15 de janeiro. Pode reativar quando quiser." |

### 4.6 Barra inferior (`BottomNav`)

- `fixed inset-x-0 bottom-0 glass border-t border-hairline pb-safe`, altura 64 + safe area, `z-(--z-nav)`, centralizada em `max-w-app`.
- 4 destinos com ícone 24 + rótulo `text-xs`: **Hoje (`Sun`) · Trilhas (`Route`) · Diário (`NotebookPen`) · Evolução (`Sprout`)**. Cada item tem 44 px de alvo, no mínimo.
- Fundo `--c-nav-bg` (branco quente a 94% com desfoque) + linha `hairline` no topo.
- **Ativo:** ponto oliva de 8 px acima do rótulo (`--c-nav-indicator-bg`) + ícone e rótulo em oliva escuro, `font-bold` (`--c-nav-fg-active`, 7,9), `aria-current="page"`. Inativo: ponto `hairline` + `text-muted`. O ponto é reforço visual; o estado também é anunciado.
- Sem badges numéricos (cobrança visual). Um ponto ocre discreto em "Hoje" só quando o dia está disponível e intocado.
- **Escondida em:** onboarding/avaliação, editor do diário com teclado aberto, checkout/confirmação de pagamento, celebração em tela cheia e `/admin`.
- Tocar no item ativo rola a tela até o topo.

### 4.7 Admin (`/admin`)

Rota separada, carregada sob demanda, protegida por papel `admin`. **Mesmos tokens, densidade maior:** desktop em primeiro lugar (`max-w-admin`), mas utilizável no tablet.

- **Layout:** barra lateral `bg-sunken` (Conteúdo · Avaliação · Regras · Convites · Planos) + área principal `bg-canvas`. Títulos `text-2xl` serifados. Corpo `text-base`, tabelas com `divide-hairline`, ações `h-11`.
- **Conteúdo:** trilhas → dias em tabela (nº, título, gratuito/pago, status, publicação).
  - Chips de status: `Rascunho` (`bg-locked-soft text-locked`), `Agendado` (`bg-waiting-soft text-waiting` + data), `Publicado` (`bg-done-soft text-done`).
- **Editor do dia:**
  - formulário em uma coluna à esquerda e **prévia "como ela vê"** à direita, renderizada com os componentes reais da tela Hoje;
  - upload de áudio por arrastar e soltar, mostrando nome, duração lida automaticamente, barra de envio e player de conferência;
  - aviso se o áudio passar de 4 min ou a atividade de 10 min (não bloqueia).
- **Agendamento:** data e hora **sempre em horário de Brasília**, com texto explícito ("Publica em 2 de dezembro, às 4h, horário de Brasília").
- **Regras (`app_settings`):** cada campo com explicação em linguagem simples e a regra RN correspondente, e confirmação antes de salvar ("Isso muda a jornada de todas as usuárias a partir de agora").
- **Ações destrutivas** (despublicar dia com usuárias, desativar convite) pedem confirmação, com contagem do impacto.
- **Privacidade visível:** rodapé fixo `text-sm text-muted` "Diários e respostas são privados e não aparecem aqui." O admin **nunca** mostra diário, respostas da avaliação ou progresso individual.

### 4.8 Entrada (cadastro, avaliação)

- **Boas-vindas:** arco com o logo + "Existe algo novo *do outro lado*." (frase do site) → "Criar minha conta" / "Já tenho conta".
- **Cadastro:** campos grandes, aceite dos termos e da política como **dois checkboxes explícitos** com links (nunca pré-marcados).
- **Avaliação:**
  - 1 pergunta por tela, frase em `font-display text-2xl`;
  - escala 1–5 em pílulas grandes com rótulos nas pontas ("Discordo totalmente" / "Concordo totalmente");
  - progresso "3 de 12" e voltar sempre disponível;
  - no fim, a escala de confiança 0–10.
- **Resultado:** arco + "Sua trilha: *Reconhecer*" + uma frase sobre o porquê + "Começar meu primeiro dia". Opção secundária: "Prefiro começar por outra trilha" (só as anteriores).

---

## 5. Definição de pronto (visual) para cada PR de tela

- [ ] Só classes da marca e tokens (sem hex, sem `p-7`, sem `shadow-lg`).
- [ ] Uma ação principal; blocos tonais nos papéis do §1; arco e itálico de destaque só em boas-vindas, paywall e celebração.
- [ ] `tests/e2e/contrast.spec.ts` verde para a tela (contraste computado de cada texto).
- [ ] Todos os estados do §3 e todos os `status` aplicáveis do §4 implementados.
- [ ] Checklist de acessibilidade §2.6.
- [ ] Microcopy revisado contra o §2.8 (nenhum "atrasada", "perdeu", "bloqueado" seco).
- [ ] Screenshot em 390 × 844 (iPhone) e 360 × 800 (Android pequeno) anexado ao PR.
