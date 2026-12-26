const MIN_CODE_SIZE = 8;
const CLEAR = 256;
const END = 257;
const MAX_CODES = 4096;

/** Append 8-bit palette indexes to a GIF as LZW-compressed image data. */
export function writeLzw(indexes: Uint8Array, out: number[]): void {
  const bytes: number[] = [];
  let bits = 0;
  let bitCount = 0;
  let codeSize = MIN_CODE_SIZE + 1;
  let nextCode = END + 1;
  let codes = new Map<number, number>();

  const emit = (code: number): void => {
    bits |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      bytes.push(bits & 255);
      bits >>>= 8;
      bitCount -= 8;
    }
  };

  emit(CLEAR);
  let prefix = indexes[0];
  for (let i = 1; i < indexes.length; i++) {
    const index = indexes[i];
    const key = (prefix << 8) | index;
    const known = codes.get(key);
    if (known !== undefined) {
      prefix = known;
      continue;
    }
    emit(prefix);
    if (nextCode === MAX_CODES) {
      emit(CLEAR);
      codes = new Map();
      nextCode = END + 1;
      codeSize = MIN_CODE_SIZE + 1;
    } else {
      if (nextCode >= 1 << codeSize) codeSize++;
      codes.set(key, nextCode++);
    }
    prefix = index;
  }
  emit(prefix);
  emit(END);
  if (bitCount > 0) bytes.push(bits & 255);

  // GIF stores the data in blocks of up to 255 bytes, ending with an empty one.
  out.push(MIN_CODE_SIZE);
  for (let i = 0; i < bytes.length; i += 255) {
    const length = Math.min(255, bytes.length - i);
    out.push(length);
    for (let j = 0; j < length; j++) out.push(bytes[i + j]);
  }
  out.push(0);
}
