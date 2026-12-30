// Native TextDecoder/TextEncoder shim for iconv-lite on Cloudflare Workers.
// Fixes Wrangler/esbuild CJS circular-export failure in iconv-lite@0.4.x
// ("Uncaught TypeError: require_streams(...) is not a function") while supporting
// UTF-8, UTF-16, ISO-8859-1, Windows-1256 (Arabic), and all standard Web encodings.

function normalizeEncoding(enc) {
  if (!enc || enc === true) return 'utf-8';
  const s = String(enc).trim().toLowerCase();
  if (s === 'utf8' || s === 'utf-8' || s === 'ascii' || s === 'binary') return 'utf-8';
  if (s === 'latin1' || s === 'iso88591' || s === 'iso-8859-1') return 'iso-8859-1';
  if (s === 'ucs2' || s === 'ucs-2' || s === 'utf16le' || s === 'utf-16le') return 'utf-16le';
  return s;
}

export function encodingExists(enc) {
  try {
    new TextDecoder(normalizeEncoding(enc));
    return true;
  } catch {
    return false;
  }
}

export function getDecoder(enc, options) {
  const label = normalizeEncoding(enc);
  let td;
  try {
    td = new TextDecoder(label, { ignoreBOM: options?.stripBOM === false });
  } catch {
    throw new Error(`Encoding not recognized: '${enc}'`);
  }
  return {
    write(buf) {
      if (!buf || buf.length === 0) return '';
      return td.decode(buf, { stream: true });
    },
    end() {
      return td.decode();
    }
  };
}

export function getEncoder() {
  const te = new TextEncoder();
  return {
    write(str) {
      return Buffer.from(te.encode(String(str ?? '')));
    },
    end() {
      return undefined;
    }
  };
}

export function decode(buf, enc, options) {
  if (typeof buf === 'string') return buf;
  const dec = getDecoder(enc, options);
  return dec.write(buf) + dec.end();
}

export function encode(str) {
  return Buffer.from(new TextEncoder().encode(String(str ?? '')));
}

const iconvLiteShim = {
  encodingExists,
  getDecoder,
  getEncoder,
  decode,
  encode,
  defaultCharUnicode: '\uFFFD',
  defaultCharSingleByte: '?'
};

export default iconvLiteShim;
