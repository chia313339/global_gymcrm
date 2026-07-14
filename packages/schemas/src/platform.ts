import { z } from 'zod';
import { baseEntity } from './common';

export const CUSTOM_FIELD_TYPES = ['text', 'textarea', 'number', 'date', 'select', 'multiselect', 'boolean', 'file'] as const;
export type CustomFieldType = (typeof CUSTOM_FIELD_TYPES)[number];

export const CUSTOM_FIELD_ENTITIES = ['student', 'staff', 'contract', 'booking'] as const;
export type CustomFieldEntity = (typeof CUSTOM_FIELD_ENTITIES)[number];

/** 自訂欄位定義（docs/02 §8）。system=true 為固定欄位鏡像：僅可改 label/順序。 */
export const customFieldDefSchema = z.object({
    ...baseEntity,
    entity: z.enum(CUSTOM_FIELD_ENTITIES),
    key: z.string().min(1), // 建立後不可改
    label: z.string().min(1),
    type: z.enum(CUSTOM_FIELD_TYPES),
    optionSetId: z.string().optional(), // select/multiselect 必填
    required: z.boolean().default(false),
    order: z.number().int().default(0),
    active: z.boolean().default(true),
    system: z.boolean().default(false),
});
export type CustomFieldDef = z.infer<typeof customFieldDefSchema>;

export const optionSetSchema = z.object({
    ...baseEntity,
    key: z.string().min(1), // payment_methods / student_goals / referral_sources / coach_specialties ...
    name: z.string().min(1),
    system: z.boolean().default(false),
    values: z
        .array(
            z.object({
                value: z.string(),
                label: z.string(),
                color: z.string().optional(),
                order: z.number().int().default(0),
                active: z.boolean().default(true),
            }),
        )
        .default([]),
});
export type OptionSet = z.infer<typeof optionSetSchema>;

export const SHARE_SCOPES = ['training', 'contracts', 'health'] as const;
export type ShareScope = (typeof SHARE_SCOPES)[number];

export const shareGrantSchema = z.object({
    ...baseEntity,
    ownerStudentId: z.string(),
    granteeEmail: z.string().email(),
    scopes: z.array(z.enum(SHARE_SCOPES)).min(1),
    status: z.enum(['pending', 'active', 'revoked']),
    respondedAt: z.string().optional(),
});
export type ShareGrant = z.infer<typeof shareGrantSchema>;

export const NOTIFICATION_TYPES = [
    'booking_reminder',
    'unsigned_session',
    'installment_overdue',
    'contract_expiring',
    'low_sessions',
    'feedback_received',
] as const;

export const notificationSchema = z.object({
    ...baseEntity,
    userType: z.enum(['staff', 'student']),
    userId: z.string(),
    type: z.enum(NOTIFICATION_TYPES),
    title: z.string(),
    body: z.string().default(''),
    link: z.string().default(''),
    readAt: z.string().optional(),
});
export type Notification = z.infer<typeof notificationSchema>;

export const FILE_KINDS = ['contract_doc', 'signature', 'avatar', 'profile_photo', 'receipt', 'org_logo'] as const;
export type FileKind = (typeof FILE_KINDS)[number];

/** 檔案大小限制（bytes）：docs/02 §8 */
export const FILE_SIZE_LIMITS: Record<FileKind, number> = {
    contract_doc: 5 * 1024 * 1024,
    signature: 500 * 1024,
    avatar: 2 * 1024 * 1024,
    profile_photo: 2 * 1024 * 1024,
    receipt: 5 * 1024 * 1024,
    org_logo: 2 * 1024 * 1024,
};
export const FILE_MIME_ALLOW: Record<FileKind, string[]> = {
    contract_doc: ['application/pdf', 'image/jpeg', 'image/png'],
    signature: ['image/png'],
    avatar: ['image/jpeg', 'image/png', 'image/webp'],
    profile_photo: ['image/jpeg', 'image/png', 'image/webp'],
    receipt: ['application/pdf', 'image/jpeg', 'image/png'],
    org_logo: ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'],
};

export const fileAssetSchema = z.object({
    ...baseEntity,
    kind: z.enum(FILE_KINDS),
    name: z.string(),
    mime: z.string(),
    size: z.number().int().min(0),
    storageRef: z.string(), // demo: idb://{id}；M7: gs://bucket/path
});
export type FileAsset = z.infer<typeof fileAssetSchema>;
