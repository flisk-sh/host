// Host key helpers. Only SHA-256 hashes of host keys are stored (see store.js).
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

export async function sha256(text) {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}
export const newHostKey = () => `host_${hex(crypto.getRandomValues(new Uint8Array(24)))}`;
export const newToken = () => hex(crypto.getRandomValues(new Uint8Array(20)));

export function bearer(request) {
  const m = /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') || '');
  return m ? m[1] : '';
}
