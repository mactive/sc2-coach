declare module 'seek-bzip' {
  const seekBzip: {
    decode(compressed: Uint8Array): Uint8Array;
  };
  export default seekBzip;
  export function decode(compressed: Uint8Array): Uint8Array;
}
