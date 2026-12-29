const originalFetch = globalThis.fetch;
const blockedHost = /(^|\.)generativelanguage\.googleapis\.com$/i;
globalThis.fetch = async (input, init) => {
  const rawUrl = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  const url = new URL(rawUrl);
  if (blockedHost.test(url.hostname)) {
    throw new Error(`Offline test isolation blocked external Gemini dispatch: ${url.hostname}`);
  }
  return originalFetch(input, init);
};
