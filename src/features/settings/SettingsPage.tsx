import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useDocumentTitle } from '../../app/useDocumentTitle';
import { Button } from '../../ui/Button';
import { Eyebrow } from '../../ui/Eyebrow';
import { signOut } from '../auth/api';
import { useAuth } from '../auth/AuthContext';

/** Configurações mínimas (S1-11: sair). Nome, fuso, notificações e exclusão chegam na S2-11/S4-09. */
export function SettingsPage() {
  useDocumentTitle('Configurações');
  const auth = useAuth();
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);
  return (
    <section className="pt-16">
      <Eyebrow>Sua conta</Eyebrow>
      <h1 className="mt-2 text-3xl">Configurações</h1>
      {auth.status === 'signed_in' && auth.email ? (
        <p className="mt-4 text-md text-body">
          Conectada como <b className="text-ink">{auth.email}</b>
        </p>
      ) : null}
      <div className="mt-8">
        <Button
          variant="secondary"
          size="md"
          loading={leaving}
          loadingLabel="Saindo…"
          onClick={() => {
            setLeaving(true);
            void signOut().then(() => navigate('/entrar', { replace: true }));
          }}
        >
          Sair da conta
        </Button>
      </div>
    </section>
  );
}
