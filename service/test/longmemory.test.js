'use strict';

const {
  createLongMemoryProvider,
} = require('../src/modules/memory/longmemory.provider');

jest.setTimeout(30000);

describe('LongMemoryProvider optional integration', () => {
  let provider;

  afterEach(async () => {
    if (provider) {
      await provider.close();
      provider = null;
    }
  });

  it('ingests and recalls through the installed longmemory package', async () => {
    provider = createLongMemoryProvider();

    await provider.ingest({
      user_id: 'alice',
      text: 'I prefer TypeScript',
    });

    const result = await provider.recall({
      text: 'What language?',
      mode: 'strict',
    });

    expect(result).toBeDefined();
    expect(Array.isArray(result.items)).toBe(true);
    expect(result.items.length).toBeGreaterThan(0);
    expect(result.context.text).toContain('TypeScript');
  });

  it('closes without an initialized memory and can close more than once', async () => {
    provider = createLongMemoryProvider();

    await expect(provider.close()).resolves.toBeUndefined();

    await provider.ingest({
      user_id: 'alice',
      text: 'I use Node.js',
    });
    await provider.close();

    await expect(provider.close()).resolves.toBeUndefined();
  });
});
