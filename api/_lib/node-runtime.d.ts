declare namespace NodeJS {
  interface ProcessEnv {
    [key: string]: string | undefined;
  }
}

declare const process: {
  env: NodeJS.ProcessEnv;
};

declare class Buffer extends Uint8Array {
  static from(value: string | Uint8Array, encoding?: string): Buffer;
  static concat(list: readonly Uint8Array[]): Buffer;
  static isBuffer(obj: unknown): obj is Buffer;
  toString(encoding?: string): string;
}

declare module 'node:crypto' {
  export interface Hash {
    update(data: string | Uint8Array, inputEncoding?: string): this;
    digest(): Buffer;
    digest(encoding: string): string;
  }
  export function createHash(algorithm: string): Hash;
  export function createHmac(algorithm: string, key: string | Uint8Array): Hash;
  export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean;
}

declare module 'node:http' {
  export interface IncomingMessage {
    on(event: 'data', listener: (chunk: Buffer | string) => void): this;
    on(event: 'end', listener: () => void): this;
    on(event: 'error', listener: (err: Error) => void): this;
  }
}
