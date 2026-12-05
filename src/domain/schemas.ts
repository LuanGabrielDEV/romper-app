import { z } from 'zod';

/** Blocos de validação comuns às respostas do banco. */
export const id = z.guid();
export const count = z.number().int().nonnegative();
export const timestamp = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), { error: 'data inválida' })
  .transform((value) => new Date(value));
