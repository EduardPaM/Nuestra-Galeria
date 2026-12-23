/* Galería compartida: una "sala" de Firestore a la que se entra con un código.
   Del código salen, en el propio teléfono, la dirección de la sala y la clave con que se cifra todo.
   El servidor solo ve datos cifrados y nunca recibe el código. */
import config from './firebase-config.js';
export const lista = !!config;
const KEY = 'galeria-sesion', PARTE = 900000, enc = new TextEncoder(), dec = new TextDecoder();
const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join(''), b64 = b => btoa(String.fromCharCode(...b)), un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const normal = c => String(c).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9ñ]/g, '');
export const sesion = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
let fb = null, fs = null;
async function abrirFs() {
  if (fs) return; fb = await import('./vendor/firebase/firebase.min.js'); const app = fb.initializeApp(config);
  fs = fb.initializeFirestore(app, { localCache: fb.persistentLocalCache({ tabManager: fb.persistentMultipleTabManager() }) });
  if (config.emulador) fb.connectFirestoreEmulator(fs, ...config.emulador);
}
const plazo = (p, ms, msg) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Object.assign(new Error(msg), { code: 'plazo' })), ms))]);
const SIN = 'No hay conexión con la galería. Revisa tu internet e intenta de nuevo.';
async function derivar(codigo) { // lento a propósito: encarece adivinar códigos
  const k = await crypto.subtle.importKey('raw', enc.encode(normal(codigo)), 'PBKDF2', false, ['deriveBits']);
  const b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('nuestra-galeria/v1'), iterations: 600000 }, k, 512));
  return { id: hex(b.subarray(0, 32)), k: b64(b.subarray(32)), codigo: String(codigo).trim() };
}
/* ---- cifrado ---- */
let ses = null, llave = null;
const usar = async s => { ses = s; llave = await crypto.subtle.importKey('raw', un64(s.k), 'AES-GCM', false, ['encrypt', 'decrypt']); };
const ref = ruta => fb.doc(fs, 'salas', ses.id, ...ruta.split('/'));
async function cerrar(ruta, bytes) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(ruta) }, llave, bytes));
  return { iv: fb.Bytes.fromUint8Array(iv), c: fb.Bytes.fromUint8Array(c), t: fb.serverTimestamp() };
}
const abrir = async (ruta, d) => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.iv.toUint8Array(), additionalData: enc.encode(ruta) }, llave, d.c.toUint8Array()));
const abrirJ = async (ruta, d) => JSON.parse(dec.decode(await abrir(ruta, d)));
// sin conexión, el cambio queda en cola en el teléfono y se envía al volver
const guardar = async (ruta, o) => { const p = fb.setDoc(ref(ruta), await cerrar(ruta, enc.encode(JSON.stringify(o)))); p.catch(() => {}); await plazo(p, navigator.onLine ? 8000 : 50, '').catch(e => { if (e.code !== 'plazo') throw e; }); };
const borrar = async ruta => { const p = fb.deleteDoc(ref(ruta)); p.catch(() => {}); await plazo(p, navigator.onLine ? 8000 : 50, '').catch(e => { if (e.code !== 'plazo') throw e; }); };

/* ---- entrar, crear y salir ---- */
export async function entrar(codigo) { // true si existe una galería con ese código
  await abrirFs(); await usar(await derivar(codigo));
  const d = await plazo(fb.getDocFromServer(ref('datos/settings')), 15000, SIN).catch(e => { throw e.code === 'unavailable' || e.code === 'plazo' ? new Error(navigator.onLine ? 'La galería no responde. Revisa tu internet; si es la primera vez, confirma que la base de datos Firestore ya está creada.' : SIN) : e; });
  if (!d.exists()) return false; await abrirJ('datos/settings', d.data()); return true;
}
export async function crear(ajustes) { await plazo(fb.setDoc(ref('datos/settings'), await cerrar('datos/settings', enc.encode(JSON.stringify(ajustes)))), 15000, SIN); }
export const recordar = () => localStorage.setItem(KEY, JSON.stringify(ses));
export async function salir() {
  localStorage.removeItem(KEY);
  try { if (fs) { await fb.terminate(fs); await fb.clearIndexedDbPersistence(fs); } } catch {}
}
const PAL = 'luna rosa mar cielo nube flor sol lluvia bosque arena perla coral miel nido faro barco puerta jazmin lirio trigo cerezo volcan estrella isla rio montana viento cometa farol violeta canela menta oliva laurel jardin espejo piano guitarra tango bolero abrazo sonrisa verano otono abril mayo agosto domingo cafe pan limon mango durazno almendra gato zorro colibri ballena tortuga gaviota ciervo buho'.split(' ');
export const sugerir = () => { const r = crypto.getRandomValues(new Uint32Array(5)); return `${PAL[r[0] % PAL.length]}-${PAL[r[1] % PAL.length]}-${PAL[r[2] % PAL.length]}-${String(r[3] % 10000).padStart(4, '0')}`; };

/* ---- archivos (fotos y canciones), en partes cifradas ---- */
export async function subir(blob, avance = () => {}) {
  const cab = enc.encode(JSON.stringify({ type: blob.type })), todo = new Uint8Array(4 + cab.length + blob.size); new DataView(todo.buffer).setUint32(0, cab.length); todo.set(cab, 4); todo.set(new Uint8Array(await blob.arrayBuffer()), 4 + cab.length);
  const n = Math.ceil(todo.length / PARTE), base = 'a' + hex(crypto.getRandomValues(new Uint8Array(9))), id = base + '_' + n;
  try { for (let i = 0; i < n; i++) { const ruta = `archivos/${base}-${i}`; await plazo(fb.setDoc(ref(ruta), await cerrar(ruta, todo.subarray(i * PARTE, (i + 1) * PARTE))), 90000, SIN); avance((i + 1) / n); } }
  catch (e) { for (let i = 0; i < n; i++) fb.deleteDoc(ref(`archivos/${base}-${i}`)).catch(() => {}); throw e.code === 'resource-exhausted' ? new Error('Se alcanzó el límite gratuito de hoy. Intenta mañana.') : e; }
  return id;
}
const partes = id => { const m = /^(a[0-9a-f]{18})_(\d{1,3})$/.exec(id); if (!m) throw new Error('Archivo no válido.'); return Array.from({ length: +m[2] }, (_, i) => `archivos/${m[1]}-${i}`); };
export async function bajar(id) {
  const l = await Promise.all(partes(id).map(async ruta => { const d = await plazo(fb.getDocFromServer(ref(ruta)), 60000, SIN); if (!d.exists()) throw new Error('El archivo ya no está.'); return abrir(ruta, d.data()); }));
  const h = new DataView(l[0].buffer, l[0].byteOffset).getUint32(0), { type } = JSON.parse(dec.decode(l[0].subarray(4, 4 + h))); l[0] = l[0].subarray(4 + h); return new Blob(l, { type });
}
export const quitar = id => { try { for (const r of partes(id)) borrar(r).catch(() => {}); } catch {} };

/* ---- misma forma que usa la galería: db.doc(...).onSnapshot / set / delete ---- */
const RUTA = { 'gallery/settings': 'datos/settings' }, meta = m => ({ fromCache: m.fromCache && navigator.onLine }); // sin internet, la copia del teléfono vale como buena
function fila(fn, mal) { let p = Promise.resolve(); return x => { p = p.then(() => fn(x)).catch(e => { console.warn('nube', e); mal?.(e); }); }; } // descifrar en orden de llegada
export async function conectar() { await abrirFs(); await usar(sesion()); return sala(); }
export function sala() {
  const cambios = { includeMetadataChanges: true };
  return {
    doc: r => { const ruta = RUTA[r] || r; return {
      set: o => guardar(ruta, o), delete: () => borrar(ruta),
      onSnapshot: (f, mal) => fb.onSnapshot(ref(ruta), cambios, fila(async s => { const d = s.exists() ? await abrirJ(ruta, s.data()) : null; f({ exists: !!d, data: () => d, metadata: meta(s.metadata) }); }, mal), mal) }; },
    collection: c => ({ onSnapshot: (f, mal) => fb.onSnapshot(fb.collection(fs, 'salas', ses.id, c), cambios, fila(async q => { const docs = (await Promise.all(q.docs.map(async x => { try { const d = await abrirJ(c + '/' + x.id, x.data()); return { id: x.id, data: () => d }; } catch { return null; } }))).filter(Boolean); f({ empty: !docs.length, docs, metadata: meta(q.metadata) }); }, mal), mal) })
  };
}
