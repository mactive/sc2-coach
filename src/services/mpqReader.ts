import { Buffer as BufferPolyfill } from 'buffer';
import { unzlibSync } from 'fflate';
import seekBzip from 'seek-bzip';

// Ensure seek-bzip works in browser / Windows WebView2 where global Buffer is undefined
if (typeof (globalThis as { Buffer?: unknown }).Buffer === 'undefined') {
  (globalThis as { Buffer?: unknown }).Buffer = BufferPolyfill;
}

const MPQ_USER_DATA_MAGIC = 0x1b51504d; // 'MPQ\x1b'
const MPQ_ARCHIVE_MAGIC = 0x1a51504d; // 'MPQ\x1a'

const MPQ_HASH_TABLE_OFFSET = 0;
const MPQ_HASH_NAME_A = 1;
const MPQ_HASH_NAME_B = 2;
const MPQ_HASH_FILE_KEY = 3;

const MPQ_FILE_COMPRESSED = 0x00000200;
const MPQ_FILE_ENCRYPTED = 0x00010000;
const MPQ_FILE_FIX_KEY = 0x00020000;
const MPQ_FILE_SINGLE_UNIT = 0x01000000;
const MPQ_FILE_SECTOR_CRC = 0x04000000;
const MPQ_FILE_EXISTS = 0x80000000;

interface HashEntry {
  nameA: number;
  nameB: number;
  blockIndex: number;
}

interface BlockEntry {
  offset: number;
  archivedSize: number;
  size: number;
  flags: number;
}

const CRYPT_TABLE = new Uint32Array(0x500);
(function initCryptTable() {
  let seed = 0x00100001;
  for (let i = 0; i < 0x100; i++) {
    let idx = i;
    for (let j = 0; j < 5; j++) {
      seed = (seed * 125 + 3) % 0x2aaaab;
      const temp1 = (seed & 0xffff) << 16;
      seed = (seed * 125 + 3) % 0x2aaaab;
      const temp2 = seed & 0xffff;
      CRYPT_TABLE[idx] = (temp1 | temp2) >>> 0;
      idx += 0x100;
    }
  }
})();

function mpqHashString(str: string, hashType: number): number {
  let seed1 = 0x7fed7fed >>> 0;
  let seed2 = 0xeeeeeeee >>> 0;
  const upper = str.toUpperCase();
  for (let i = 0; i < upper.length; i++) {
    const ch = upper.charCodeAt(i);
    const tableVal = CRYPT_TABLE[(hashType << 8) + ch];
    seed1 = (tableVal ^ ((seed1 + seed2) >>> 0)) >>> 0;
    seed2 = (ch + seed1 + seed2 + ((seed2 << 5) >>> 0) + 3) >>> 0;
  }
  return seed1 >>> 0;
}

function decryptBlock(data: Uint32Array, key: number): void {
  let k = key >>> 0;
  let seed = 0xeeeeeeee >>> 0;
  for (let i = 0; i < data.length; i++) {
    seed = (seed + CRYPT_TABLE[0x400 + (k & 0xff)]) >>> 0;
    const ch = (data[i] ^ ((k + seed) >>> 0)) >>> 0;
    k = (((~k << 21) + 0x11111111) | (k >>> 11)) >>> 0;
    seed = (ch + seed + ((seed << 5) >>> 0) + 3) >>> 0;
    data[i] = ch;
  }
}

function decryptBytes(bytes: Uint8Array, key: number): Uint8Array {
  const copy = new Uint8Array(bytes);
  const wordCount = Math.floor(copy.length / 4);
  const view = new DataView(copy.buffer, copy.byteOffset, copy.byteLength);
  const words = new Uint32Array(wordCount);
  for (let i = 0; i < wordCount; i++) {
    words[i] = view.getUint32(i * 4, true);
  }
  decryptBlock(words, key);
  for (let i = 0; i < wordCount; i++) {
    view.setUint32(i * 4, words[i], true);
  }
  return copy;
}

function decompressSector(data: Uint8Array, expectedSize: number): Uint8Array {
  if (data.length === expectedSize) {
    return data;
  }
  const compType = data[0];
  const payload = data.subarray(1);
  if (compType === 0x10) {
    // BZip2 (standard for SC2Replay event streams)
    return seekBzip.decode(payload);
  }
  if (compType === 0x02) {
    // Zlib
    return unzlibSync(payload);
  }
  if (compType === 0x00) {
    return payload;
  }
  throw new Error(`不支持的 MPQ 压缩标志位: 0x${compType.toString(16)}`);
}

export class MpqArchive {
  private readonly bytes: Uint8Array;
  private readonly view: DataView;
  private readonly archiveOffset: number;
  private readonly sectorSize: number;
  private readonly hashTable: HashEntry[];
  private readonly blockTable: BlockEntry[];
  public readonly userDataHeader: Uint8Array | null;

  constructor(buffer: ArrayBuffer | Uint8Array) {
    this.bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    this.view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);

    if (this.bytes.length < 32) {
      throw new Error('文件过小，不是有效的 .SC2Replay 录像文件');
    }

    const firstMagic = this.view.getUint32(0, true);
    if (firstMagic === MPQ_USER_DATA_MAGIC) {
      const archiveHeaderOffset = this.view.getUint32(8, true);
      const userDataHeaderSize = this.view.getUint32(12, true);
      this.userDataHeader = this.bytes.subarray(16, 16 + userDataHeaderSize);
      this.archiveOffset = archiveHeaderOffset;
    } else if (firstMagic === MPQ_ARCHIVE_MAGIC) {
      this.userDataHeader = null;
      this.archiveOffset = 0;
    } else {
      throw new Error('文件头不匹配，请确认选择的是暴雪 .SC2Replay 录像文件');
    }

    const magic = this.view.getUint32(this.archiveOffset, true);
    if (magic !== MPQ_ARCHIVE_MAGIC) {
      throw new Error('MPQ 归档头损坏，无法解析录像');
    }

    const sectorSizeShift = this.view.getUint16(this.archiveOffset + 14, true);
    this.sectorSize = 512 << sectorSizeShift;

    const hashTableOffset = this.view.getUint32(this.archiveOffset + 16, true);
    const blockTableOffset = this.view.getUint32(this.archiveOffset + 20, true);
    const hashTableEntries = this.view.getUint32(this.archiveOffset + 24, true);
    const blockTableEntries = this.view.getUint32(this.archiveOffset + 28, true);

    // Read & decrypt hash table
    const hashStart = this.archiveOffset + hashTableOffset;
    const hashRaw = this.bytes.subarray(hashStart, hashStart + hashTableEntries * 16);
    const hashDec = decryptBytes(hashRaw, mpqHashString('(hash table)', MPQ_HASH_FILE_KEY));
    const hashView = new DataView(hashDec.buffer, hashDec.byteOffset, hashDec.byteLength);
    this.hashTable = [];
    for (let i = 0; i < hashTableEntries; i++) {
      const off = i * 16;
      this.hashTable.push({
        nameA: hashView.getUint32(off, true),
        nameB: hashView.getUint32(off + 4, true),
        blockIndex: hashView.getUint32(off + 12, true),
      });
    }

    // Read & decrypt block table
    const blockStart = this.archiveOffset + blockTableOffset;
    const blockRaw = this.bytes.subarray(blockStart, blockStart + blockTableEntries * 16);
    const blockDec = decryptBytes(blockRaw, mpqHashString('(block table)', MPQ_HASH_FILE_KEY));
    const blockView = new DataView(blockDec.buffer, blockDec.byteOffset, blockDec.byteLength);
    this.blockTable = [];
    for (let i = 0; i < blockTableEntries; i++) {
      const off = i * 16;
      this.blockTable.push({
        offset: blockView.getUint32(off, true),
        archivedSize: blockView.getUint32(off + 4, true),
        size: blockView.getUint32(off + 8, true),
        flags: blockView.getUint32(off + 12, true),
      });
    }
  }

  public readFile(filename: string): Uint8Array | null {
    const tableLen = this.hashTable.length;
    if (tableLen === 0) return null;

    const startIdx = mpqHashString(filename, MPQ_HASH_TABLE_OFFSET) & (tableLen - 1);
    const nameA = mpqHashString(filename, MPQ_HASH_NAME_A);
    const nameB = mpqHashString(filename, MPQ_HASH_NAME_B);

    let blockIdx = -1;
    for (let i = 0; i < tableLen; i++) {
      const entry = this.hashTable[(startIdx + i) & (tableLen - 1)];
      if (entry.blockIndex === 0xffffffff) {
        return null;
      }
      if (entry.nameA === nameA && entry.nameB === nameB && entry.blockIndex < this.blockTable.length) {
        blockIdx = entry.blockIndex;
        break;
      }
    }

    if (blockIdx === -1) return null;
    const block = this.blockTable[blockIdx];
    if ((block.flags & MPQ_FILE_EXISTS) === 0 || block.size === 0) {
      return new Uint8Array(0);
    }

    const fileStart = this.archiveOffset + block.offset;
    const rawData = this.bytes.subarray(fileStart, fileStart + block.archivedSize);

    const isEncrypted = (block.flags & MPQ_FILE_ENCRYPTED) !== 0;
    const isCompressed = (block.flags & MPQ_FILE_COMPRESSED) !== 0;
    const isSingleUnit = (block.flags & MPQ_FILE_SINGLE_UNIT) !== 0;
    const hasSectorCrc = (block.flags & MPQ_FILE_SECTOR_CRC) !== 0;

    let fileKey = 0;
    if (isEncrypted) {
      const baseName = filename.split(/[\\/]/).pop() ?? filename;
      fileKey = mpqHashString(baseName, MPQ_HASH_FILE_KEY);
      if ((block.flags & MPQ_FILE_FIX_KEY) !== 0) {
        fileKey = ((fileKey + block.offset) ^ block.size) >>> 0;
      }
    }

    if (isSingleUnit) {
      const data = isEncrypted ? decryptBytes(rawData, fileKey) : rawData;
      return isCompressed ? decompressSector(data, block.size) : data.slice(0, block.size);
    }

    if (!isCompressed) {
      if (!isEncrypted) {
        return rawData.slice(0, block.size);
      }
      const out = new Uint8Array(block.size);
      const numSectors = Math.ceil(block.size / this.sectorSize);
      for (let s = 0; s < numSectors; s++) {
        const sOff = s * this.sectorSize;
        const sLen = Math.min(this.sectorSize, block.size - sOff);
        const dec = decryptBytes(rawData.subarray(sOff, sOff + sLen), (fileKey + s) >>> 0);
        out.set(dec, sOff);
      }
      return out;
    }

    // Multi-sector compressed file: starts with sector offset table
    const numSectors = Math.ceil(block.size / this.sectorSize);
    const offsetCount = numSectors + 1 + (hasSectorCrc ? 1 : 0);
    const tableBytes = rawData.subarray(0, offsetCount * 4);
    const decodedTable = isEncrypted
      ? decryptBytes(tableBytes, (fileKey - 1) >>> 0)
      : tableBytes;
    const tableView = new DataView(
      decodedTable.buffer,
      decodedTable.byteOffset,
      decodedTable.byteLength
    );

    const offsets: number[] = [];
    for (let i = 0; i <= numSectors; i++) {
      offsets.push(tableView.getUint32(i * 4, true));
    }

    const result = new Uint8Array(block.size);
    let writePos = 0;
    for (let s = 0; s < numSectors; s++) {
      const start = offsets[s];
      const end = offsets[s + 1];
      const expectedLen = Math.min(this.sectorSize, block.size - writePos);
      let sectorRaw = rawData.subarray(start, end);
      if (isEncrypted) {
        sectorRaw = decryptBytes(sectorRaw, (fileKey + s) >>> 0);
      }
      const unpacked = decompressSector(sectorRaw, expectedLen);
      result.set(unpacked.subarray(0, expectedLen), writePos);
      writePos += expectedLen;
    }

    return result;
  }
}
