import { Blob as NodeBlob } from 'node:buffer';
import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';

// Garante compatibilidade entre fake-indexeddb (structuredClone do Node) e Blob em testes jsdom
if (typeof globalThis !== 'undefined') {
  globalThis.Blob = NodeBlob as unknown as typeof globalThis.Blob;
}
