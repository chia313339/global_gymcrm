/**
 * Mock 儲存層：記憶體為主、IndexedDB write-through 持久化（docs/03 §3）。
 * - 資料量小（數百筆），init 一次全載入記憶體，之後同步讀寫、非同步落盤
 * - 無 IndexedDB 環境（vitest/隱私模式）自動降級為純記憶體
 */
const DB_NAME = 'gymcrm-demo';
const STORE_COLLECTIONS = 'collections';
const STORE_BLOBS = 'blobs';
const STORE_META = 'meta';

type Row = Record<string, unknown> & { id: string };

export class MockDb {
    private mem = new Map<string, Row[]>();
    private blobsMem = new Map<string, Blob>();
    private idb: IDBDatabase | null = null;
    persistent = false;

    private async openIdb(): Promise<IDBDatabase | null> {
        if (typeof indexedDB === 'undefined') return null;
        return new Promise((resolve) => {
            const req = indexedDB.open(DB_NAME, 1);
            req.onupgradeneeded = () => {
                const db = req.result;
                if (!db.objectStoreNames.contains(STORE_COLLECTIONS)) db.createObjectStore(STORE_COLLECTIONS);
                if (!db.objectStoreNames.contains(STORE_BLOBS)) db.createObjectStore(STORE_BLOBS);
                if (!db.objectStoreNames.contains(STORE_META)) db.createObjectStore(STORE_META);
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(null);
            req.onblocked = () => resolve(null);
        });
    }

    private tx(store: string, mode: IDBTransactionMode) {
        return this.idb!.transaction(store, mode).objectStore(store);
    }

    private idbGet<T>(store: string, key: string): Promise<T | undefined> {
        return new Promise((resolve) => {
            const req = this.tx(store, 'readonly').get(key);
            req.onsuccess = () => resolve(req.result as T);
            req.onerror = () => resolve(undefined);
        });
    }

    private idbPut(store: string, key: string, value: unknown): Promise<void> {
        return new Promise((resolve) => {
            const req = this.tx(store, 'readwrite').put(value, key);
            req.onsuccess = () => resolve();
            req.onerror = () => resolve();
        });
    }

    private idbKeys(store: string): Promise<string[]> {
        return new Promise((resolve) => {
            const req = this.tx(store, 'readonly').getAllKeys();
            req.onsuccess = () => resolve((req.result as string[]) ?? []);
            req.onerror = () => resolve([]);
        });
    }

    /** @returns 'loaded' 既有資料 / 'fresh' 需灌 seed（首次或版本不符） */
    async init(seedVersion: number): Promise<'loaded' | 'fresh'> {
        this.idb = await this.openIdb();
        this.persistent = !!this.idb;
        if (!this.idb) return 'fresh';

        const meta = await this.idbGet<{ seedVersion: number }>(STORE_META, 'seed');
        if (!meta || meta.seedVersion !== seedVersion) {
            await this.wipe();
            await this.idbPut(STORE_META, 'seed', { seedVersion });
            return 'fresh';
        }
        const keys = await this.idbKeys(STORE_COLLECTIONS);
        for (const key of keys) {
            const rows = await this.idbGet<Row[]>(STORE_COLLECTIONS, key);
            this.mem.set(key, rows ?? []);
        }
        return keys.length ? 'loaded' : 'fresh';
    }

    async wipe(): Promise<void> {
        this.mem.clear();
        this.blobsMem.clear();
        if (!this.idb) return;
        await Promise.all(
            [STORE_COLLECTIONS, STORE_BLOBS].map(
                (store) =>
                    new Promise<void>((resolve) => {
                        const req = this.tx(store, 'readwrite').clear();
                        req.onsuccess = () => resolve();
                        req.onerror = () => resolve();
                    }),
            ),
        );
    }

    list<T extends Row>(name: string): T[] {
        if (!this.mem.has(name)) this.mem.set(name, []);
        return this.mem.get(name) as T[];
    }

    replaceAll(name: string, rows: Row[]): void {
        this.mem.set(name, rows);
        void this.persist(name);
    }

    /** 寫入單筆（upsert）並落盤 */
    save(name: string, row: Row): void {
        const rows = this.list(name);
        const i = rows.findIndex((r) => r.id === row.id);
        if (i >= 0) rows[i] = row;
        else rows.push(row);
        void this.persist(name);
    }

    remove(name: string, id: string): void {
        const rows = this.list(name);
        const i = rows.findIndex((r) => r.id === id);
        if (i >= 0) rows.splice(i, 1);
        void this.persist(name);
    }

    private async persist(name: string): Promise<void> {
        if (!this.idb) return;
        await this.idbPut(STORE_COLLECTIONS, name, this.mem.get(name) ?? []);
    }

    async loadAll(data: Record<string, Row[]>): Promise<void> {
        for (const [name, rows] of Object.entries(data)) {
            this.mem.set(name, rows);
            if (this.idb) await this.idbPut(STORE_COLLECTIONS, name, rows);
        }
    }

    async putBlob(id: string, blob: Blob): Promise<void> {
        this.blobsMem.set(id, blob);
        if (this.idb) await this.idbPut(STORE_BLOBS, id, blob);
    }

    async getBlob(id: string): Promise<Blob | undefined> {
        if (this.blobsMem.has(id)) return this.blobsMem.get(id);
        if (!this.idb) return undefined;
        const blob = await this.idbGet<Blob>(STORE_BLOBS, id);
        if (blob) this.blobsMem.set(id, blob);
        return blob;
    }
}
