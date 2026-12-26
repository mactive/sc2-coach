/**
 * Self-describing Blizzard SC2 VersionedDecoder (TLV binary format).
 * Works across ALL StarCraft II patches (including 5.0.14 / 5.0.15 / future patches)
 * without requiring patch-specific protocol schema files for replay.header,
 * replay.details, and replay.tracker.events.
 */

export type VersionedValue =
  | null
  | boolean
  | number
  | bigint
  | Uint8Array
  | VersionedValue[]
  | { __choiceTag: number; value: VersionedValue }
  | Map<number, VersionedValue>;

const utf8Decoder = new TextDecoder('utf-8');

export class Sc2VersionedDecoder {
  private pos = 0;
  private readonly view: DataView;

  constructor(private readonly data: Uint8Array) {
    this.view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  }

  public isDone(): boolean {
    return this.pos >= this.data.length;
  }

  private readByte(): number {
    if (this.pos >= this.data.length) {
      throw new Error(`SC2 VersionedDecoder EOF at ${this.pos}`);
    }
    return this.data[this.pos++];
  }

  /**
   * Blizzard zigzag-encoded variable-length integer (uses BigInt to prevent 53-bit overflow on timestamps)
   */
  public readVIntBig(): bigint {
    let b = this.readByte();
    const negative = (b & 1) !== 0;
    let result = BigInt((b >> 1) & 0x3f);
    let shift = 6n;
    while ((b & 0x80) !== 0) {
      b = this.readByte();
      result |= BigInt(b & 0x7f) << shift;
      shift += 7n;
    }
    return negative ? -result : result;
  }

  public readVInt(): number {
    return Number(this.readVIntBig());
  }

  public readValue(): VersionedValue {
    const tag = this.readByte();
    switch (tag) {
      case 0x00: {
        // Array
        const len = this.readVInt();
        const arr: VersionedValue[] = new Array(len);
        for (let i = 0; i < len; i++) {
          arr[i] = this.readValue();
        }
        return arr;
      }
      case 0x01: {
        // BitBlob
        const bitLen = this.readVInt();
        const byteLen = Math.ceil(bitLen / 8);
        const slice = this.data.subarray(this.pos, this.pos + byteLen);
        this.pos += byteLen;
        return slice;
      }
      case 0x02: {
        // ByteBlob
        const byteLen = this.readVInt();
        const slice = this.data.subarray(this.pos, this.pos + byteLen);
        this.pos += byteLen;
        return slice;
      }
      case 0x03: {
        // Choice
        const choiceTag = this.readVInt();
        const value = this.readValue();
        return { __choiceTag: choiceTag, value };
      }
      case 0x04: {
        // Optional
        const exists = this.readByte();
        return exists !== 0 ? this.readValue() : null;
      }
      case 0x05: {
        // Struct (tag -> value)
        const fieldCount = this.readVInt();
        const map = new Map<number, VersionedValue>();
        for (let i = 0; i < fieldCount; i++) {
          const fieldTag = this.readVInt();
          const fieldVal = this.readValue();
          map.set(fieldTag, fieldVal);
        }
        return map;
      }
      case 0x06: {
        // Bool / Uint8
        return this.readByte();
      }
      case 0x07: {
        // FourCC / Uint32 big-endian
        const val = this.view.getUint32(this.pos, false);
        this.pos += 4;
        return val;
      }
      case 0x08: {
        // Int64 big-endian
        const hi = BigInt(this.view.getInt32(this.pos, false));
        const lo = BigInt(this.view.getUint32(this.pos + 4, false));
        this.pos += 8;
        return (hi << 32n) | lo;
      }
      case 0x09: {
        // VInt
        const big = this.readVIntBig();
        if (big >= BigInt(Number.MIN_SAFE_INTEGER) && big <= BigInt(Number.MAX_SAFE_INTEGER)) {
          return Number(big);
        }
        return big;
      }
      default:
        throw new Error(`未知的 SC2 VersionedDecoder 类型标识: 0x${tag.toString(16)} @ ${this.pos - 1}`);
    }
  }
}

export function asStruct(val: VersionedValue | undefined): Map<number, VersionedValue> | null {
  return val instanceof Map ? val : null;
}

export function asArray(val: VersionedValue | undefined): VersionedValue[] {
  return Array.isArray(val) ? val : [];
}

export function asNumber(val: VersionedValue | undefined, fallback = 0): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'bigint') return Number(val);
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (val && typeof val === 'object' && '__choiceTag' in val) {
    return asNumber(val.value, fallback);
  }
  return fallback;
}

export function asString(val: VersionedValue | undefined): string {
  if (val instanceof Uint8Array) {
    return utf8Decoder.decode(val);
  }
  return typeof val === 'string' ? val : '';
}
