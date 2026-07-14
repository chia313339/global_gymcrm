import { MockEngine, type Actor, type MockRuntimeOptions } from './engine';
import { createServices } from './services';

export interface MockProviderConfig extends MockRuntimeOptions {
    seedVersion: number;
    buildSeed: () => Record<string, unknown[]>;
}

export function createMockProvider(config: MockProviderConfig) {
    const engine = new MockEngine({ getActor: config.getActor, ephemeral: config.ephemeral }, config.seedVersion, config.buildSeed);
    return {
        mode: 'mock' as const,
        engine, // demo 面板與測試用（http provider 無此屬性）
        ...createServices(engine),
        /** demo 輔助（重置/延遲/錯誤注入；DEMO_MODE 面板） */
        demo: {
            reset: () => engine.reset(),
            controls: () => engine.controls(),
            setControls: (c: ReturnType<typeof engine.controls>) => engine.setControls(c),
        },
    };
}

export type ApiProvider = ReturnType<typeof createMockProvider>;
export type { Actor };
