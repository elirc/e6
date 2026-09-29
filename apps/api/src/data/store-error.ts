/** Expected store failures retain a useful HTTP status through Fastify. */
export class StoreError extends Error {
  constructor(message: string, readonly statusCode: 400 | 403 | 404) {
    super(message);
    this.name = "StoreError";
  }
}
