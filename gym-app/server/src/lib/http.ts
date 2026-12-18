import { z } from 'zod';

/** Błąd z komunikatem, który wolno pokazać użytkownikowi. retryAfter (s) → nagłówek Retry-After. */
export class HttpError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public retryAfter?: number,
  ) {
    super(message);
  }
}

export function parse<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new HttpError(400, `${issue.path.join('.') || 'body'}: ${issue.message}`);
  }
  return result.data;
}

export const uuidParam = z.object({ id: z.uuid() });
