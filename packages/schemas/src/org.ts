import { z } from 'zod';
import { baseEntity } from './common';

/** 一天內多時段（純 HH:mm，無時區） */
export const dayHoursSchema = z.array(z.object({ open: z.string(), close: z.string() }));
export const weekHoursSchema = z.object({
    mon: dayHoursSchema,
    tue: dayHoursSchema,
    wed: dayHoursSchema,
    thu: dayHoursSchema,
    fri: dayHoursSchema,
    sat: dayHoursSchema,
    sun: dayHoursSchema,
});
export type WeekHours = z.infer<typeof weekHoursSchema>;

/** org 級營運規則（docs/02 §2；admin/booking-rules 可調） */
export const orgSettingsSchema = z.object({
    bookingCancelHours: z.number().int().min(0).default(8),
    noShowDeduct: z.boolean().default(true),
    lowSessionThreshold: z.number().int().min(0).default(3),
    contractExpiryAlertDays: z.number().int().min(0).default(30),
    unsignedAlertHours: z.number().int().min(0).default(24),
});
export type OrgSettings = z.infer<typeof orgSettingsSchema>;

export const orgSchema = z.object({
    ...baseEntity,
    name: z.string().min(1),
    logoAssetId: z.string().optional(),
    timezone: z.string().default('Asia/Taipei'),
    currency: z.string().default('TWD'),
    defaultLocale: z.string().default('zh-TW'),
    settings: orgSettingsSchema,
});
export type Org = z.infer<typeof orgSchema>;

export const subscriptionSchema = z.object({
    ...baseEntity,
    plan: z.enum(['trial', 'basic', 'pro']),
    status: z.enum(['active', 'expired', 'cancelled']),
    validUntil: z.string(),
    limits: z.object({
        branches: z.number().int(),
        staff: z.number().int(),
        students: z.number().int(),
    }),
});
export type Subscription = z.infer<typeof subscriptionSchema>;

export const branchSchema = z.object({
    ...baseEntity,
    name: z.string().min(1), // 🔒
    code: z.string().default(''),
    managerStaffIds: z.array(z.string()), // 🔒 至少 1 位（provider 強制）
    phone: z.string().optional(),
    address: z.string().optional(),
    businessHours: weekHoursSchema,
    active: z.boolean().default(true),
    custom: z.record(z.unknown()).default({}),
});
export type Branch = z.infer<typeof branchSchema>;

export const roomResourceSchema = z.object({
    ...baseEntity,
    branchId: z.string(),
    name: z.string().min(1),
    capacity: z.number().int().min(1).default(1),
    color: z.string().default('#4361ee'),
    active: z.boolean().default(true),
});
export type RoomResource = z.infer<typeof roomResourceSchema>;
