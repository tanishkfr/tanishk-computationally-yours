const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
export function injectPngPhys(u8, ppi = 300) {
  const ppm = Math.round(ppi / 0.0254); // 11811 for 300 PPI
  const chunk = new Uint8Array(4 + 4 + 9 + 4);
  const dv = new DataView(chunk.buffer);
  dv.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  dv.setUint32(8, ppm);
  dv.setUint32(12, ppm);
  chunk[16] = 1; // unit = metres
  dv.setUint32(17, crc32(chunk.subarray(4, 17)));
  // Insert immediately after PNG signature (8) + IHDR chunk (4+4+13+4 = 25) => offset 33
  const out = new Uint8Array(u8.length + chunk.length);
  out.set(u8.subarray(0, 33), 0);
  out.set(chunk, 33);
  out.set(u8.subarray(33), 33 + chunk.length);
  return out;
}


export async function attachPrintProfile(bytes) {
  const response = await fetch('./archive/study-a-icc.chunk');
  if (!response.ok) throw new Error('Could not load the archived sRGB print profile.');
  const profile = new Uint8Array(await response.arrayBuffer());
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunks = [bytes.subarray(0, 33), profile];
  for (let offset = 33; offset < bytes.length;) {
    const end = offset + view.getUint32(offset) + 12;
    const type = view.getUint32(offset + 4);
    // The archived profile takes precedence over any browser colour declaration.
    if (![0x69434350, 0x73524742, 0x63494350].includes(type)) chunks.push(bytes.subarray(offset, end));
    offset = end;
  }
  return new Blob(chunks, { type: 'image/png' });
}
