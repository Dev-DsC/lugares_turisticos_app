import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

interface Esquemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

/**
 * Valida con zod y guarda el resultado en req.validated.
 * En Express 5 req.query es de solo lectura, por eso nunca se reasigna.
 */
export function validate(esquemas: Esquemas): RequestHandler {
  return (req, _res, next) => {
    try {
      const validated: NonNullable<typeof req.validated> = {};
      if (esquemas.params) validated.params = esquemas.params.parse(req.params);
      if (esquemas.query) validated.query = esquemas.query.parse(req.query);
      if (esquemas.body) validated.body = esquemas.body.parse(req.body ?? {});
      req.validated = validated;
      next();
    } catch (err) {
      next(err);
    }
  };
}
