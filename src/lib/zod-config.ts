import { z } from 'zod';

/**
 * Zod 4 compila validadores com `new Function` quando o ambiente permite e, para descobrir isso,
 * tenta um `new Function('')` na primeira validação. Com a CSP de produção (`script-src 'self'`,
 * vercel.json) a tentativa é bloqueada e gera um relatório de violação a cada carregamento.
 * O modo jitless pula a sondagem e valida sem gerar código. Importado antes de tudo no main.tsx.
 */
z.config({ jitless: true });
