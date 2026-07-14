import { ApiError, FILE_MIME_ALLOW, FILE_SIZE_LIMITS, type FileAsset, type FileKind } from '@gymcrm/schemas';
import type { MockEngine } from '../engine';
import { nowIso, uid } from '../util';

/**
 * 檔案服務（demo：IndexedDB blob；M7 → GCS 簽名 URL）。
 * builtin:// 開頭的 storageRef 由 getUrl 產生離線 SVG 佔位圖（seed 資料用，無外部請求）。
 */
const urlCache = new Map<string, string>();

function builtinSvg(ref: string): string {
    // 依 ref 決定樣式：signature → 簽名筆跡；photo → 漸層形象照；doc → 文件示意
    const seedNum = [...ref].reduce((s, ch) => s + ch.charCodeAt(0), 0);
    if (ref.includes('signature')) {
        const dx = (seedNum % 40) - 20;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="160" viewBox="0 0 400 160"><rect width="400" height="160" fill="white"/><path d="M40 ${100 + (seedNum % 15)} C ${90 + dx} 30, ${130 - dx} 130, ${180 + dx} 70 S ${260 - dx} 40, ${300 + dx} 90 S 350 110, 370 80" stroke="#1b2e4b" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M60 125 C 120 ${118 + (seedNum % 8)}, 240 ${122 - (seedNum % 6)}, 340 118" stroke="#1b2e4b" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.6"/></svg>`;
        return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    }
    if (ref.includes('doc')) {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400" viewBox="0 0 300 400"><rect width="300" height="400" fill="#f7f8fa"/><rect x="30" y="30" width="240" height="18" rx="4" fill="#d3d8e3"/><rect x="30" y="70" width="180" height="10" rx="3" fill="#e3e7f0"/>${Array.from({ length: 10 }, (_, i) => `<rect x="30" y="${100 + i * 24}" width="${240 - (i % 3) * 30}" height="8" rx="3" fill="#e9edf5"/>`).join('')}<rect x="170" y="350" width="100" height="24" rx="4" fill="#dfe4ee"/></svg>`;
        return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    }
    // 形象照：漸層 + 啞鈴剪影
    const hues = [222, 262, 152, 38, 200, 350];
    const h = hues[seedNum % hues.length] ?? 222;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="750" viewBox="0 0 600 750"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},70%,55%)"/><stop offset="1" stop-color="hsl(${(h + 40) % 360},65%,40%)"/></linearGradient></defs><rect width="600" height="750" fill="url(#g)"/><g fill="white" opacity="0.85" transform="translate(300 340)"><circle r="70" cy="-90"/><path d="M-90 30 a90 90 0 0 1 180 0 v120 h-180 z"/></g><g stroke="white" stroke-width="16" opacity="0.5" stroke-linecap="round"><line x1="180" y1="600" x2="420" y2="600"/><rect x="140" y="570" width="34" height="60" rx="8" fill="white" stroke="none"/><rect x="426" y="570" width="34" height="60" rx="8" fill="white" stroke="none"/></g></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function createFileService(engine: MockEngine) {
    return {
        /** 上傳（前端已擋一次，provider 再擋一次——雙保險） */
        async upload(kind: FileKind, file: { name: string; type: string; size: number; blob?: Blob; dataUrl?: string }): Promise<FileAsset> {
            await engine.begin();
            engine.actor();
            if (file.size > FILE_SIZE_LIMITS[kind]) {
                throw new ApiError('FILE_TOO_LARGE', `${kind} max ${Math.round(FILE_SIZE_LIMITS[kind] / 1024 / 1024)}MB`);
            }
            if (!FILE_MIME_ALLOW[kind].includes(file.type)) {
                throw new ApiError('FILE_TYPE_INVALID', file.type);
            }
            const now = nowIso();
            const id = uid();
            let storageRef = `idb://${id}`;
            if (file.blob) {
                await engine.db.putBlob(id, file.blob);
            } else if (file.dataUrl) {
                storageRef = file.dataUrl;
            }
            const asset: FileAsset = {
                id,
                orgId: engine.org().id,
                createdAt: now,
                updatedAt: now,
                kind,
                name: file.name,
                mime: file.type,
                size: file.size,
                storageRef,
            };
            return engine.save('files', asset);
        },

        async get(id: string): Promise<FileAsset> {
            await engine.begin();
            return engine.byId('files', id);
        },

        /** 取得可顯示 URL（objectURL / dataURL / builtin 佔位圖） */
        async getUrl(id: string): Promise<string> {
            await engine.ensureReady();
            if (urlCache.has(id)) return urlCache.get(id)!;
            const asset = engine.byId('files', id);
            let url: string;
            if (asset.storageRef.startsWith('builtin://')) {
                url = builtinSvg(asset.storageRef);
            } else if (asset.storageRef.startsWith('data:')) {
                url = asset.storageRef;
            } else {
                const blob = await engine.db.getBlob(id);
                if (!blob) {
                    url = builtinSvg('builtin://doc/missing');
                } else if (typeof URL !== 'undefined' && URL.createObjectURL) {
                    url = URL.createObjectURL(blob);
                } else {
                    url = '';
                }
            }
            urlCache.set(id, url);
            return url;
        },

        async remove(id: string): Promise<void> {
            await engine.begin();
            const asset = engine.byId('files', id);
            if (asset.kind === 'signature') throw new ApiError('SYSTEM_PROTECTED', 'signatures are immutable');
            engine.remove('files', id);
            urlCache.delete(id);
        },
    };
}
