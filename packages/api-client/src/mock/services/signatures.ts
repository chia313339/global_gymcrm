import { ApiError, FILE_SIZE_LIMITS, type SignatureRecord } from '@gymcrm/schemas';
import type { MockEngine } from '../engine';
import { nowIso, uid } from '../util';

export interface SignatureView extends SignatureRecord {
    bookingStartAt: string;
    coachName: string;
    courseTypeName: string;
}

export function createSignatureService(engine: MockEngine) {
    const decorate = (sig: SignatureRecord): SignatureView => {
        const booking = engine.all('bookings').find((b) => b.id === sig.bookingId);
        return {
            ...sig,
            bookingStartAt: booking?.startAt ?? '',
            coachName: engine.all('staff').find((s) => s.id === booking?.coachId)?.name ?? '',
            courseTypeName: engine.all('courseTypes').find((c) => c.id === booking?.courseTypeId)?.name ?? '',
        };
    };

    return {
        /**
         * 建立簽名（HUB 端由 hub.sign 轉呼叫；不可刪除、不可覆寫 🔒）
         * dataUrl：簽名 PNG（≤500KB）
         */
        async create(bookingId: string, studentId: string, dataUrl: string, device: string): Promise<SignatureRecord> {
            await engine.begin();
            const booking = engine.byId('bookings', bookingId);
            if (booking.status !== 'completed') throw new ApiError('NOT_SIGNABLE', booking.status);
            if (booking.signatureId) throw new ApiError('ALREADY_SIGNED');
            if (!booking.studentIds.includes(studentId)) throw new ApiError('FORBIDDEN', 'not your session');

            const size = Math.ceil((dataUrl.length * 3) / 4);
            if (size > FILE_SIZE_LIMITS.signature) throw new ApiError('FILE_TOO_LARGE', 'signature > 500KB');

            const now = nowIso();
            const assetId = uid();
            // dataUrl 直接作為 storageRef（demo；M7 → GCS）
            engine.save('files', {
                id: assetId,
                orgId: booking.orgId,
                createdAt: now,
                updatedAt: now,
                kind: 'signature',
                name: `${bookingId}.png`,
                mime: 'image/png',
                size,
                storageRef: dataUrl,
            });
            const hashSource = `${bookingId}|${studentId}|${now}|${dataUrl.length}`;
            let hash = 0;
            for (let i = 0; i < hashSource.length; i++) hash = (hash * 31 + hashSource.charCodeAt(i)) | 0;
            const sig: SignatureRecord = {
                id: uid(),
                orgId: booking.orgId,
                createdAt: now,
                updatedAt: now,
                bookingId,
                studentId,
                imageAssetId: assetId,
                signedAt: now,
                device,
                hash: `demo-${(hash >>> 0).toString(16)}`,
            };
            engine.save('signatures', sig);
            engine.save('bookings', { ...booking, signatureId: sig.id, updatedAt: now });
            return sig;
        },

        async byStudent(studentId: string): Promise<SignatureView[]> {
            await engine.begin();
            engine.assertCan('students.view');
            return engine
                .all('signatures')
                .filter((s) => s.studentId === studentId)
                .sort((a, b) => b.signedAt.localeCompare(a.signedAt))
                .map(decorate);
        },

        async byContract(contractId: string): Promise<SignatureView[]> {
            await engine.begin();
            engine.assertCan('contracts.view');
            const bookingIds = new Set(engine.all('bookings').filter((b) => b.contractId === contractId).map((b) => b.id));
            return engine
                .all('signatures')
                .filter((s) => bookingIds.has(s.bookingId))
                .sort((a, b) => b.signedAt.localeCompare(a.signedAt))
                .map(decorate);
        },

        async get(id: string): Promise<SignatureView> {
            await engine.begin();
            engine.assertCan('students.view');
            return decorate(engine.byId('signatures', id));
        },
    };
}
