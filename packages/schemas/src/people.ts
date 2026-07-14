import { z } from 'zod';
import { baseEntity } from './common';

export const coachProfileSchema = z.object({
    bio: z.string().default(''),
    specialties: z.array(z.string()).default([]),
    certifications: z.array(z.object({ name: z.string(), issuer: z.string().default(''), year: z.number().int().optional() })).default([]),
    experienceYears: z.number().int().min(0).optional(),
    photoAssetIds: z.array(z.string()).max(5).default([]), // 🔒 最多 5 張
    socialLinks: z.object({ instagram: z.string().optional(), line: z.string().optional(), facebook: z.string().optional() }).default({}),
    published: z.boolean().default(false),
});
export type CoachProfile = z.infer<typeof coachProfileSchema>;

export const staffSchema = z.object({
    ...baseEntity,
    name: z.string().min(1), // 🔒
    email: z.string().email(), // 🔒 登入帳號，租戶內唯一
    phone: z.string().optional(),
    status: z.enum(['active', 'invited', 'suspended', 'left']), // 🔒
    avatarAssetId: z.string().optional(),
    calendarColor: z.string().default('#4361ee'), // 行事曆固定配色（docs/04 §1）
    coachProfile: coachProfileSchema.optional(),
    custom: z.record(z.unknown()).default({}),
});
export type Staff = z.infer<typeof staffSchema>;

export const roleSchema = z.object({
    ...baseEntity,
    key: z.string().min(1),
    name: z.string().min(1),
    system: z.boolean().default(false),
    editable: z.boolean().default(true),
    scopeLevel: z.enum(['org', 'branch', 'own']),
    permissions: z.array(z.string()),
});
export type Role = z.infer<typeof roleSchema>;

export const roleAssignmentSchema = z.object({
    ...baseEntity,
    staffId: z.string(),
    roleKey: z.string(),
    scope: z.enum(['org', 'branch']),
    branchId: z.string().optional(), // scope=branch 必填（provider 強制）
});
export type RoleAssignment = z.infer<typeof roleAssignmentSchema>;

export const healthProfileSchema = z.object({
    goals: z.array(z.string()).default([]),
    injuries: z.array(z.object({ part: z.string(), description: z.string().default(''), since: z.string().optional() })).default([]),
    conditions: z.array(z.string()).default([]),
    emergencyContact: z.object({ name: z.string().default(''), phone: z.string().default(''), relation: z.string().default('') }).default({}),
    trainingNotes: z.string().default(''),
});
export type HealthProfile = z.infer<typeof healthProfileSchema>;

export const studentSchema = z.object({
    ...baseEntity,
    name: z.string().min(1), // 🔒
    email: z.string().email(), // 🔒 HUB 登入識別，租戶內唯一
    phone: z.string().optional(),
    gender: z.enum(['male', 'female', 'other']).optional(),
    birthday: z.string().optional(),
    primaryBranchId: z.string(), // 🔒
    status: z.enum(['trial', 'active', 'paused', 'churned']), // 🔒
    tags: z.array(z.string()).default([]),
    coachIds: z.array(z.string()).default([]),
    healthProfile: healthProfileSchema.default({}),
    hubStatus: z.enum(['not_invited', 'invited', 'activated']).default('not_invited'),
    note: z.string().default(''),
    archived: z.boolean().default(false),
    custom: z.record(z.unknown()).default({}),
});
export type Student = z.infer<typeof studentSchema>;

export const healthRecordSchema = z.object({
    ...baseEntity,
    studentId: z.string(),
    date: z.string(),
    heightCm: z.number().positive().optional(),
    weightKg: z.number().positive().optional(),
    bodyFatPct: z.number().min(0).max(100).optional(),
    muscleKg: z.number().positive().optional(),
    visceralFat: z.number().min(0).optional(),
    note: z.string().default(''),
    measuredBy: z.string().optional(),
});
export type HealthRecord = z.infer<typeof healthRecordSchema>;

/** bmi 衍生值（顯示層使用，不落庫） */
export function bmiOf(r: Pick<HealthRecord, 'heightCm' | 'weightKg'>): number | null {
    if (!r.heightCm || !r.weightKg) return null;
    const m = r.heightCm / 100;
    return Math.round((r.weightKg / (m * m)) * 10) / 10;
}
