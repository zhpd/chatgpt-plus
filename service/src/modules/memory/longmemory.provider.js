'use strict';

const vm = require('node:vm');

const { createRequire } = require('node:module');

const nativeRequire = createRequire(__filename);

let longMemoryModulePromise;

async function importLongMemory() {
  try {
    return await import('longmemory');
  } catch (error) {
    // Jest's CommonJS VM cannot service dynamic import without
    // --experimental-vm-modules. Retry through a VM script using the main
    // context's native ESM loader; older runtimes fall back to native require.
    if (error && error.name === 'TypeError' && /dynamic import callback/.test(error.message)) {
      if (vm.constants.USE_MAIN_CONTEXT_DEFAULT_LOADER) {
        const script = new vm.Script("import('longmemory')", {
          filename: __filename,
          importModuleDynamically: vm.constants.USE_MAIN_CONTEXT_DEFAULT_LOADER,
        });
        return script.runInThisContext();
      }
      return nativeRequire('longmemory');
    }
    throw error;
  }
}

function loadLongMemory() {
  if (!longMemoryModulePromise) {
    longMemoryModulePromise = importLongMemory();
  }
  return longMemoryModulePromise;
}

class LongMemoryProvider {
  constructor(options = {}) {
    this.options = options;
    this.memoryPromise = null;
  }

  async init() {
    if (!this.memoryPromise) {
      this.memoryPromise = (async () => {
        const { createMemory } = await loadLongMemory();
        return createMemory(this.options);
      })();
    }
    return this.memoryPromise;
  }

  async ingest(input) {
    const memory = await this.init();
    return memory.ingest(input);
  }

  async recall(input) {
    const memory = await this.init();
    return memory.recall(input);
  }

  async close() {
    if (!this.memoryPromise) {
      return;
    }
    const memory = await this.memoryPromise;
    this.memoryPromise = null;
    return memory.close();
  }
}

function createLongMemoryProvider(options) {
  return new LongMemoryProvider(options);
}

module.exports = {
  LongMemoryProvider,
  createLongMemoryProvider,
  loadLongMemory,
};
