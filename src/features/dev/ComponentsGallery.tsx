// Componentes base (src/ui) com seus estados, na galeria /dev/ui (só em desenvolvimento).
// tests/e2e/ui-gallery.spec.ts e contrast.spec.ts rodam sobre esta página.
import { RotateCcw, RotateCw } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { ArchFrame } from '../../ui/ArchFrame';
import { Banner } from '../../ui/Banner';
import { BarChart } from '../../ui/BarChart';
import { Button, ButtonLink } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Dialog } from '../../ui/Dialog';
import { EmptyState } from '../../ui/EmptyState';
import { Eyebrow } from '../../ui/Eyebrow';
import { Fab } from '../../ui/Fab';
import { TextArea, TextField } from '../../ui/Field';
import { IconButton } from '../../ui/IconButton';
import { ProgressBar } from '../../ui/ProgressBar';
import { ProgressRing } from '../../ui/ProgressRing';
import { Sheet } from '../../ui/Sheet';
import { Skeleton } from '../../ui/Skeleton';
import { StatTile } from '../../ui/StatTile';
import { StreakDots } from '../../ui/StreakDots';

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-4 rounded-xl bg-canvas p-6">
      <h3 className="text-xl">{title}</h3>
      {children}
    </section>
  );
}

const WEEKS = [
  { label: '19 out', value: 2 },
  { label: '26 out', value: 3 },
  { label: '2 nov', value: 3 },
  { label: '9 nov', value: 5 },
  { label: '16 nov', value: 4 },
  { label: '23 nov', value: 6 },
  { label: '30 nov', value: 7 },
];

export function ComponentsGallery() {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [answer, setAnswer] = useState('Voltar a estudar. Sempre digo que não é a hora.');

  return (
    <section aria-labelledby="componentes" className="mt-10">
      <h2 id="componentes" className="text-2xl">
        Componentes base
      </h2>
      <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(22rem,1fr))] gap-6">
        <Group title="Botões">
          <Button fullWidth>Salvar minha resposta</Button>
          <Button fullWidth loading loadingLabel="Salvando…">
            Salvar minha resposta
          </Button>
          <Button fullWidth variant="secondary" size="md">
            Tenho um código do evento
          </Button>
          <Button fullWidth disabled>
            Continuar
          </Button>
          <ButtonLink to="/diario" variant="secondary" size="md">
            Abrir meu diário
          </ButtonLink>
          <Button variant="danger" size="md">
            Excluir minha conta e meus dados
          </Button>
          <div className="flex items-center gap-3 text-ink">
            <IconButton
              label="Voltar 15 segundos"
              variant="outline"
              icon={<RotateCcw size={20} strokeWidth={1.75} />}
            />
            <IconButton
              label="Avançar 15 segundos"
              variant="outline"
              icon={<RotateCw size={20} strokeWidth={1.75} />}
            />
            <Fab label="Escrever no diário" floating={false} />
          </div>
        </Group>

        <Group title="Cards tonais">
          <Card>
            <Eyebrow>Trilha Reconhecer</Eyebrow>
            <p className="font-display text-xl text-ink">Dia 12 de 21</p>
          </Card>
          <Card tone="olive">
            <Eyebrow>Áudio do dia · 3 min</Eyebrow>
            <p className="mt-2 font-display text-2xl text-ink">Coragem para recomeçar</p>
          </Card>
          <Card tone="sand">
            <Eyebrow>Pergunta do dia</Eyebrow>
            <p className="mt-2 font-display text-xl text-ink">
              O que você deixou de fazer por medo esta semana?
            </p>
          </Card>
          <Card tone="clay">
            <Eyebrow>Atividade prática</Eyebrow>
            <p className="mt-1 text-sm text-muted">8 minutos</p>
          </Card>
          <Card tone="terra">
            <Eyebrow>Trilha 3</Eyebrow>
            <p className="mt-1 font-display text-2xl text-ink">Mudar a Relação</p>
          </Card>
        </Group>

        <Group title="Progresso e evolução">
          <div className="flex items-center gap-4">
            <ProgressRing value={0.6} label="da trilha Reconhecer" />
            <div className="flex-1">
              <ProgressBar value={0.57} label="Trilha Reconhecer" valueText="12 de 21 dias" />
            </div>
          </div>
          <StreakDots days={[true, true, true, true, true, false, false]} />
          <BarChart title="Atividades por semana" data={WEEKS} unit="dias" />
          <div className="grid grid-cols-2 gap-4">
            <StatTile tone="sand" label="Vitórias" value={32} />
            <StatTile tone="clay" label="Ações" value={47} />
          </div>
        </Group>

        <Group title="Campos">
          <TextField label="Seu nome" hint="Como você quer ser chamada" />
          <TextField
            label="E-mail"
            type="email"
            defaultValue="mariana@"
            error="Confira o e-mail digitado."
          />
          <TextArea
            label="Sua resposta"
            labelNote="só você lê"
            maxLength={500}
            value={answer}
            onChange={(event) => {
              setAnswer(event.target.value);
            }}
          />
        </Group>

        <Group title="Avisos e estados">
          <Banner tone="info">
            Você já caminhou bastante hoje. O próximo dia está aberto, mas ele rende mais amanhã.
          </Banner>
          <Banner tone="warning">Sem internet. Seu texto fica guardado aqui.</Banner>
          <Banner tone="success">Salvo</Banner>
          <Banner tone="error">
            Não conseguimos salvar agora. Seu texto está guardado e vamos tentar de novo.
          </Banner>
          <Skeleton label="Carregando seu dia" />
          <EmptyState eyebrow="Primeira página" title="Escreva do seu jeito">
            Tudo o que você escrever fica só com você.
          </EmptyState>
        </Group>

        <Group title="Arco, sheet e diálogo">
          <ArchFrame>
            <Eyebrow>Seus 7 primeiros dias</Eyebrow>
            <p className="mt-2 font-display text-2xl text-ink">
              Você <em className="accent">começou</em>. Que tal continuar?
            </p>
          </ArchFrame>
          <Button
            variant="secondary"
            size="md"
            onClick={() => {
              setSheetOpen(true);
            }}
          >
            Abrir sheet
          </Button>
          <Button
            variant="secondary"
            size="md"
            onClick={() => {
              setDialogOpen(true);
            }}
          >
            Abrir diálogo
          </Button>
        </Group>
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen} title="Atividade prática">
        <p className="text-md">Escreva três frases começando com “Hoje eu…”.</p>
        <div className="mt-6">
          <Button
            fullWidth
            onClick={() => {
              setSheetOpen(false);
            }}
          >
            Fiz a atividade
          </Button>
        </div>
      </Sheet>

      <Dialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Excluir sua conta?"
        actions={
          <>
            <Button variant="danger" size="md">
              Excluir minha conta e meus dados
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={() => {
                setDialogOpen(false);
              }}
            >
              Manter minha conta
            </Button>
          </>
        }
      >
        Você terá 7 dias para desistir. Depois disso, seus dados são apagados.
      </Dialog>
    </section>
  );
}
