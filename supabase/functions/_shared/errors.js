export class EdgeError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export const safeError = (error) => error instanceof EdgeError
  ? error
  : new EdgeError('internal_error', 'Não foi possível concluir o pedido.', 500);

export const errorResponse = (error, headers = {}) => {
  const safe = safeError(error);
  return Response.json({ error: { code: safe.code, message: safe.message } }, {
    status: safe.status,
    headers,
  });
};
