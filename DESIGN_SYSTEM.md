# DESIGN_SYSTEM — Romper por Dentro

> **Etapa 3** · linguagem visual e regras por tela, prontas para a Sprint 1 (03/12).
> Tokens: `src/styles/design-tokens.css` · Tailwind v4: `src/styles/tailwind.css` · Amostra renderizada: `docs/design/amostra-etapa3.png`.
> Regras de negócio citadas como **RN-xx** (`SPECS.md`). Estados e RPCs como em `ARCHITECTURE.md`.

**Referência de marca:** o site de vendas do evento, [A Coragem para Romper e Recomeçar](https://acoragempararomper.vercel.app/), inspecionado em 27/11/2026 com Playwright (estilos computados + capturas no celular e no desktop). Os valores medidos estão marcados com `[SITE]` nos tokens.

![Amostra dos tokens aplicados: Hoje, Pergunta + Trilha e Paywall](docs/design/amostra-etapa3.png)

---

## 1. Direção estética: editorial orgânico

O site trata o evento como um **convite**, não como uma venda: muito respiro, títulos serifados grandes, uma palavra em itálico terracota carregando a emoção e linhas finas no lugar de caixas. O app herda essa voz, mas é usado **todo dia por poucos minutos**. Por isso fica **mais quieto** que o site: menos decoração, mais foco no passo do dia.

| Atributo | No site | No app |
|---|---|---|
| Atmosfera | Papel creme, luz quente | Igual. Fundo `canvas` (#FBF8F3) em todas as telas |
| Voz visual | Títulos grandes com palavra em itálico | **No máximo 1 itálico de destaque por tela** |
| Estrutura | Linhas finas nude, sem caixas | Divisórias `hairline`. Card só quando agrupa uma ação |
| Ação | Botão pílula terracota | **Uma pílula terracota por tela** (a ação principal) |
| Assinatura | Moldura em **arco** com borda dupla e gradiente aurora | Reservada a momentos especiais: áudio do dia, capa da trilha, paywall, celebração |
| Ritmo | Linha do tempo numerada em círculos | Mapa de dias da trilha |
| Fecho | Banda verde-oliva com texto creme | Faixas de **privacidade** e de **celebração** |

### Motivos da marca (use, não invente outros)

1. **Arco:** `rounded-arch` + borda `frame` + `p-2` + interior `rounded-arch bg-aurora`. No máximo 1 por tela.
2. **Itálico de destaque:** `<em class="accent">` dentro de um título serifado. Destaca a palavra que carrega o sentimento ("Hoje, *um passo* de cada vez").
3. **Rótulo em itálico ocre:** classe `kicker`. Contexto acima do título ("Dia 4 de 21 · Reconhecer"). Substitui os rótulos em caixa-alta.
4. **Linha fina:** `border-hairline` / `divide-hairline`. Separa sem pesar.
5. **Círculo numerado:** marca os dias da trilha e as etapas.
6. **Tile de ícone:** quadrado 44 px, `rounded-md bg-tile`, ícone terracota.
7. **Banda oliva:** `bg-inverse text-on-inverse`. Para garantias (privacidade) e conquistas.

### Não fazer
- Gradientes fora do `bg-aurora`, sombras escuras, preto puro, branco puro como fundo.
- Mais de uma ação terracota visível ao mesmo tempo.
- Caixa-alta em frases, negrito em títulos serifados, itálico em parágrafos.
- Cor como único sinal de estado: sempre acompanhada de ícone e texto.
- Marquee e carrosséis automáticos (o site usa, o app não: geram ruído na prática diária).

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
npm i tailwindcss@4.1.17 @tailwindcss/vite@4.1.17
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

**Manifest do PWA:** `background_color: #FBF8F3` e `theme_color: #FBF8F3` (barra de status creme, como o site). Ícone: monograma "R" do logo em terracota sobre creme (arte final com a marca).

### 2.2 Cor (60 · 30 · 10)

| Proporção | Papel | Classes | Valor |
|---|---|---|---|
| 60% | Superfícies | `bg-canvas` (fundo), `bg-sunken` (seção recuada), `bg-raised` (card), `bg-tile` (tile, trilho) | areia · linho · nude |
| 30% | Texto | `text-ink` (títulos), `text-body` (leitura), `text-muted` (apoio) | cacau |
| 10% | Ação e destaque | `bg-action`, `text-highlight`, `.accent`, `text-link` | terracota |

**Significado fixo de cada família de cor:**

| Cor | Significa | Exemplos |
|---|---|---|
| **Terracota** | O que fazer agora; emoção | Botão principal, dia de hoje, itálico de destaque, foco |
| **Oliva** | Feito, seguro, crescimento | Dia concluído, sincronizado, faixa de privacidade, celebração |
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

**Armadilhas medidas, já tratadas nos tokens:**
- O cacau `#7A6A60` reprova sobre linho (4,37). Por isso `text-muted` usa `#6B5B51`.
- Terracota sobre o tile nude dá 4,43: **não** escreva texto terracota em `bg-tile`. O ícone pode, porque exige só 3:1.
- No fim do gradiente aurora, o ocre (4,18) e a terracota (4,48) reprovam. Dentro de `bg-aurora`, `kicker` e `.accent` **escurecem sozinhos** por escopo de variável.
- `hairline` (1,6) é decorativa. Nunca use como borda de campo: use `border-control`.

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

**Regras:**
- **Títulos serifados sempre em peso regular** (como no site). Hierarquia vem do tamanho, não do negrito.
- Sans em **700** só em botões, rótulos de campo e item ativo. Em **500**, raramente, para dar ênfase em linha.
- Itálico: só no `kicker`, no `.accent` e em citação. Nunca em parágrafo.
- Números de métrica: `font-display tabular-nums` (Evolução, preço, tempo do player).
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
| Padding de card | `p-6` (24) |

**Layout:**
- Coluna única `max-w-app` (480 px), centralizada no tablet e no desktop. Fora dela, `bg-sunken`.
- Ação principal na **zona do polegar**: no fim do conteúdo, largura total, `h-14`.
- Conteúdo que rola usa `pb-nav` para não ficar atrás da barra inferior.
- Topo com `pt-safe`. Telas sem barra inferior usam `pb-safe`.

**Forma:** `rounded-sm` (8) campos internos · `rounded-md` (12) tiles · `rounded-lg` (20) cards e fotos · `rounded-xl` (28) sheets · `rounded-pill` botões, chips e indicador da barra · `rounded-arch` arco. Regra de aninhamento: raio interno = raio externo − padding.

**Elevação (luz quente, nunca preta):**

| Nível | Classe | Uso |
|---|---|---|
| flat | — | padrão: hierarquia por espaço e linha |
| raised | `shadow-raised` | card de ação, botão play |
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
| **Botão principal** | `h-14 w-full rounded-pill bg-action text-on-action font-bold text-md pressable focus-ring` | hover `bg-action-hover` · pressionado `bg-action-pressed` · carregando: spinner + texto mantido ("Salvando…") e `aria-busy` · desabilitado: evite; prefira explicar o que falta. **1 por tela.** |
| **Botão secundário** | `h-11 rounded-pill border border-control text-ink font-bold text-base` | hover `bg-secondary-hover`. Ações alternativas ("Tenho um código do evento"). |
| **Link de texto** | `text-link font-bold underline underline-offset-4 decoration-hairline` | hover `text-link-hover`. Área de toque com `tap` quando estiver isolado. |
| **Botão destrutivo** | `bg-danger text-on-danger` (pílula) | Só em diálogo de confirmação, nunca na tela principal. |
| **Botão de ícone** | `tap rounded-pill grid place-items-center text-ink hover:bg-sunken` | Sempre com `aria-label`. |
| **Card** | `rounded-lg bg-raised p-6 shadow-raised` | Só quando agrupa conteúdo + ação. Sem card dentro de card. |
| **Moldura em arco** | externo `rounded-arch border border-frame p-2` → interno `rounded-arch bg-aurora px-6 pt-16 pb-6` | 1 por tela. O conteúdo fica nos 2/3 de baixo (o topo do arco é respiro). |
| **Tile de ícone** | `size-11 rounded-md bg-tile text-highlight grid place-items-center` | Decorativo: ícone com `aria-hidden`. |
| **Chip de filtro** | `h-11 px-4 rounded-pill border border-control text-sm` · ativo: `bg-today-soft text-today border-today-solid` | `aria-pressed`. |
| **Campo / área de texto** | `rounded-lg border border-control bg-raised p-4 text-md text-body focus-ring` · rótulo `text-sm font-bold text-ink` acima | Erro: `border-error` + mensagem `text-error text-sm` com ícone. Contador opcional `text-xs text-muted`. |
| **Barra de progresso** | trilho `h-1.5 rounded-pill bg-tile` · preenchimento `bg-action`, transição `ease-gentle` | `role="progressbar"` com `aria-valuetext`. |
| **Indicador de etapas** | círculo `size-6`: feito `bg-done` + `Check` · atual `border-2 border-today-solid` · pendente `border border-control` | Texto ao lado de cada círculo. |
| **Faixa de aviso** | `rounded-lg p-4 text-sm` em `bg-info-soft text-info` / `bg-warning-soft text-warning` / `bg-success-soft text-success` / `bg-error-soft text-error` | Com ícone. Não bloqueia. `aria-live="polite"`. |
| **Banda oliva** | `rounded-lg bg-inverse text-on-inverse p-4`, destaque `text-on-inverse-accent font-display italic` | Privacidade e celebração. |
| **Sheet** | de baixo para cima, `rounded-t-xl bg-canvas shadow-overlay pb-safe`, véu `bg-overlay` | Fecha com arrastar, `Esc` e botão "Fechar". Foco preso dentro. |
| **Diálogo** | `rounded-xl bg-canvas shadow-modal p-6 max-w-app` | Para ações irreversíveis. Botão destrutivo + "Manter minha conta". |
| **Skeleton** | blocos `bg-sunken rounded-md` com pulso de opacidade (sem shimmer) | Some com reduced-motion. |
| **Estado vazio** | `kicker` + título `text-2xl` + 1 frase + 1 ação | Sempre convida ("Escreva a primeira página do seu diário"). |
| **Escala de confiança 0–10** | 11 botões `size-11 rounded-pill border border-control font-display tabular-nums`, em 2 linhas (0–5, 6–10) · selecionado `bg-action text-on-action` | `role="radiogroup"`, setas do teclado; extremos rotulados "Nada confiante" / "Totalmente confiante". |

---

## 4. Telas

Estrutura comum: `px-gutter pt-safe pb-nav` · `kicker` de contexto → título `text-3xl` → conteúdo → **uma** ação principal no fim. Respiro mínimo de `mt-12` entre blocos.

### 4.1 Hoje

**Ordem vertical (status `available`):**
1. `kicker` "Dia 4 de 21 · Reconhecer" → título `text-3xl` com 1 `.accent` ("Hoje, *um passo* de cada vez.").
2. **Card de áudio em arco** (o único arco da tela).
3. **Indicador de etapas:** Áudio · Pergunta · Atividade. As três são independentes (D-08), e qualquer ordem é aceita.
4. **Pergunta do dia:** `kicker` "Pergunta do dia" → pergunta em `font-display text-2xl` → campo com rótulo "Sua resposta · só você lê" → **ação principal "Salvar minha resposta"**.
5. **Atividade prática:** tile de ícone + título `text-xl` + "8 minutos" (`text-sm text-muted`) + instruções `text-md max-w-reading` → **"Fiz a atividade"**.
6. A ação principal acompanha o fluxo: só a próxima etapa pendente fica com botão terracota. As concluídas viram linha com `Check` oliva e "Concluído", e as demais usam botão secundário.

**Card de áudio:**
- Título do áudio `text-xl`, duração `text-sm text-muted`.
- Play/pause `size-16 rounded-pill bg-action shadow-raised`, com troca de ícone em `duration-fast`.
- −15 / +15: `tap`, com rótulos "Voltar 15 segundos" / "Avançar 15 segundos".
- Barra de progresso arrastável: trilho de 6 px dentro de uma área de toque de 44 px, `role="slider"`, `aria-valuetext="1 minuto e 54 segundos de 3 minutos e 5 segundos"`.
- Tempos `text-xs tabular-nums`.
- Quando chegar a 80%: microcelebração discreta (o círculo "Áudio" vira oliva com `Check`) + `aria-live` "Áudio concluído".
- **Media Session:**
  - `metadata = { title: <título do dia>, artist: 'Romper por Dentro', album: <trilha>, artwork: [capa 512 px] }`;
  - handlers `play`, `pause`, `seekbackward` (15 s), `seekforward` (15 s) e `seekto`;
  - `setPositionState` a cada `timeupdate` (com throttle de 1 s);
  - progresso enviado ao banco a cada ~15 s e ao pausar ou terminar (fila offline se não houver rede).
- Offline: chip `CloudOff` "Disponível offline" quando o áudio estiver em cache.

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

**`pace_hint` (já concluiu um dia hoje, RN-05):** faixa `bg-info-soft text-info` com ícone `Sprout`, **acima** do próximo dia, sem bloquear: *"Você já caminhou bastante hoje. O próximo dia está aberto, mas ele rende mais amanhã."* A ação do próximo dia vira **secundária** ("Seguir mesmo assim") e não há botão terracota. A decisão continua dela.

### 4.2 Trilhas

- Título `text-3xl` "Suas *trilhas*". Lista vertical das 4 trilhas do Método ROMPER, na ordem: **Reconhecer · Romper · Mudar a Relação · Partir para a Ação**.
- **Card de trilha:**
  - capa em arco pequeno (`rounded-arch`, 72 × 96) com o número da trilha em `font-display`;
  - nome `text-xl`;
  - subtítulo `text-sm text-calm` (oliva, como os subtítulos do site);
  - progresso "4 de 21 dias" + barra.
  - Trilha atual: borda `border-today-solid`. Concluída: chip "Concluída" `bg-done-soft text-done`. Futura: `text-muted` + `Lock` + "Abre ao concluir *Romper*".
- **Detalhe da trilha:** a linha do tempo do site ("O que acontece no encontro, em ordem"). Círculos `size-11` ligados por uma linha vertical `border-l border-hairline`.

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
- **Banda oliva fixa no topo da lista (primeira visita e sempre no estado vazio):** `ShieldCheck` + "Seu diário é *só seu*. Nem a nossa equipe consegue ler." Depois da primeira visita, vira um ícone `ShieldCheck` ao lado do título com tooltip/sheet explicativo.
- **Filtros (chips):** Tudo · Respostas do dia · Vitórias · Ações · Livre.
- **Entrada na lista:** data `text-sm text-muted` ("Terça, 2 de dezembro") → tipo em `kicker` ("Resposta do dia 4", "Vitória") → primeiras 3 linhas `text-md text-body line-clamp-3`. Divisória `divide-hairline`, sem cards.
- **Ação principal:** "Escrever no diário" (pílula fixa acima da barra inferior, `pb-nav`). O editor é uma tela cheia simples: tipo (Livre / Vitória / Ação) em chips + título opcional + texto `text-md leading-relaxed`. Salvamento automático com indicador.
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
- **Destaque principal:** sequência atual em `font-display text-4xl tabular-nums` + "dias seguidos" + recorde em `text-sm text-muted` ("Seu recorde: 12"). Se a sequência for **0**: "Cada dia que você volta conta." e o total de dias concluídos vira o número principal. **Nunca** mostrar um "0" grande.
- **Dias ativos por semana:** barras verticais `bg-done` (uma cor só, sem grade, sem eixo Y). Rótulo da semana `text-xs text-muted`; valor em cima da barra só na semana atual. Tabela alternativa acessível (`<table class="sr-only">`).
- **Vitórias e ações:** dois blocos lado a lado, cada um com tile de ícone (`Sparkles` / `Footprints`), número `font-display text-3xl tabular-nums`, rótulo e link "Ver no diário" (abre o diário filtrado).
- **Confiança para agir (0–10):** "Quando começou: 3 → Hoje: 6", em `font-display`, mais uma linha discreta (sparkline `stroke-done`) com os check-ins. Ação principal da tela: **"Registrar como estou hoje"**, que abre um sheet com a escala 0–10.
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
- **Ativo:** pílula `bg-today-soft` atrás do ícone (64 × 32), ícone e rótulo `text-today font-bold`, `aria-current="page"`. Inativo: `text-muted`.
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
- [ ] Uma ação principal terracota; no máximo um arco e um itálico de destaque.
- [ ] Todos os estados do §3 e todos os `status` aplicáveis do §4 implementados.
- [ ] Checklist de acessibilidade §2.6.
- [ ] Microcopy revisado contra o §2.8 (nenhum "atrasada", "perdeu", "bloqueado" seco).
- [ ] Screenshot em 390 × 844 (iPhone) e 360 × 800 (Android pequeno) anexado ao PR.
