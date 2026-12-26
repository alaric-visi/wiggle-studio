import type { ByteWriter } from "./byte-writer.ts";

const MIN_CODE_SIZE = 8;
const CLEAR = 256;
const END = 257;
const MAX_CODES = 4096;
const TABLE_SIZE = 1 << 14;

/** Append 8-bit palette indexes to a GIF as LZW-compressed image data. */
export function writeLzw(indexes: Uint8Array, out: ByteWriter): void {
  // Known sequences, in a hash table: a key is (prefix code, next index).
  const keys = new Int32Array(TABLE_SIZE).fill(-1);
  const codes = new Int16Array(TABLE_SIZE);
  // GIF stores the data in blocks of up to 255 bytes, ending with an empty one.
  const block = new Uint8Array(255);
  let blockLength = 0;
  let bits = 0;
  let bitCount = 0;
  let codeSize = MIN_CODE_SIZE + 1;
  let nextCode = END + 1;

  const endBlock = (): void => {
    if (!blockLength) return;
    out.byte(blockLength);
    out.bytes(block.subarray(0, blockLength));
    blockLength = 0;
  };
  const putByte = (value: number): void => {
    block[blockLength++] = value;
    if (blockLength === 255) endBlock();
  };
  const emit = (code: number): void => {
    bits |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      putByte(bits & 255);
      bits >>>= 8;
      bitCount -= 8;
    }
  };

  out.byte(MIN_CODE_SIZE);
  emit(CLEAR);
  let prefix = indexes[0];
  for (let i = 1; i < indexes.length; i++) {
    const index = indexes[i];
    const key = (prefix << 8) | index;
    let slot = (Math.imul(key, 0x9e3779b1) >>> 18) & (TABLE_SIZE - 1);
    while (keys[slot] !== -1 && keys[slot] !== key) slot = (slot + 1) & (TABLE_SIZE - 1);
    if (keys[slot] === key) {
      prefix = codes[slot];
      continue;
    }
    emit(prefix);
    if (nextCode === MAX_CODES) {
      emit(CLEAR);
      keys.fill(-1);
      nextCode = END + 1;
      codeSize = MIN_CODE_SIZE + 1;
    } else {
      if (nextCode >= 1 << codeSize) codeSize++;
      keys[slot] = key;
      codes[slot] = nextCode++;
    }
    prefix = index;
  }
  emit(prefix);
  emit(END);
  if (bitCount > 0) putByte(bits & 255);
  endBlock();
  out.byte(0);
}
