/** Tipos de consentimento exigidos para usar o app (RN-12). Push e e-mail são opcionais. */
export type RequiredConsent = 'terms' | 'privacy';

export interface ConsentVersions {
  terms: string;
  privacy: string;
}

export interface ConsentRecord {
  kind: string;
  version: string;
  granted: boolean;
  createdAt: string;
}

const REQUIRED: readonly RequiredConsent[] = ['terms', 'privacy'];

/**
 * Consentimentos que faltam: para cada tipo obrigatório, vale o registro MAIS RECENTE
 * (consents é append-only), que precisa ser um aceite da versão vigente.
 */
export function pendingConsents(
  current: ConsentVersions,
  records: readonly ConsentRecord[],
): RequiredConsent[] {
  return REQUIRED.filter((kind) => {
    const latest = records
      .filter((record) => record.kind === kind)
      .reduce<ConsentRecord | undefined>(
        (newest, record) =>
          !newest || Date.parse(record.createdAt) > Date.parse(newest.createdAt) ? record : newest,
        undefined,
      );
    return !(latest?.granted === true && latest.version === current[kind]);
  });
}
