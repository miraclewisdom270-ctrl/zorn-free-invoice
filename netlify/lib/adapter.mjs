export function adapt(handler) {
  return function onRequest(context) {
    globalThis.__CF_ENV__ = context.env;
    return handler(context.request);
  };
}
