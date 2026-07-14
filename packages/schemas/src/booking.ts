import { z } from 'zod';
import { baseEntity } from './common';

export const BOOKING_STATUSES = ['scheduled', 'completed', 'no_show', 'cancelled'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const bookingSchema = z.object({
    ...baseEntity,
    branchId: z.string(), // 🔒
    coachId: z.string(), // 🔒
    studentIds: z.array(z.string()).min(1), // 🔒 團課可多學生
    contractId: z.string().optional(), // 扣堂來源；體驗課可無
    courseTypeId: z.string(), // 🔒
    roomResourceId: z.string().optional(),
    startAt: z.string(), // 🔒 ISO
    endAt: z.string(), // 🔒
    status: z.enum(BOOKING_STATUSES), // 🔒
    completedAt: z.string().optional(),
    cancelledAt: z.string().optional(),
    cancelReason: z.string().optional(),
    deducted: z.boolean().default(false),
    deductedSessions: z.number().int().min(0).default(0),
    trainingRecordId: z.string().optional(),
    signatureId: z.string().optional(),
    recurrenceGroupId: z.string().optional(), // 每週重複產生的群組（實體展開）
    note: z.string().default(''),
});
export type Booking = z.infer<typeof bookingSchema>;

export const exerciseSchema = z.object({
    ...baseEntity,
    name: z.string().min(1),
    nameI18n: z.record(z.string()).optional(), // 內建動作提供多語（資料級翻譯）
    category: z.enum(['strength', 'cardio', 'stretch', 'functional']),
    muscleGroups: z.array(z.string()).default([]), // chest/back/legs/shoulders/arms/core/full_body
    equipment: z.string().optional(), // barbell/dumbbell/machine/bodyweight/kettlebell/band/cardio_machine
    system: z.boolean().default(false),
    active: z.boolean().default(true),
});
export type Exercise = z.infer<typeof exerciseSchema>;

export const trainingSetSchema = z.object({
    setNo: z.number().int().positive(),
    reps: z.number().int().min(0),
    weightKg: z.number().min(0),
    rpe: z.number().min(1).max(10).optional(),
    restSec: z.number().int().min(0).optional(),
    note: z.string().optional(),
});
export type TrainingSet = z.infer<typeof trainingSetSchema>;

export const trainingItemSchema = z.object({
    exerciseId: z.string(),
    order: z.number().int().min(0),
    type: z.enum(['strength', 'cardio', 'stretch']),
    sets: z.array(trainingSetSchema).default([]),
    cardio: z.object({ durationMin: z.number().min(0), distanceKm: z.number().min(0).optional(), level: z.string().optional() }).optional(),
});
export type TrainingItem = z.infer<typeof trainingItemSchema>;

export const studentFeedbackSchema = z.object({
    rating: z.number().int().min(1).max(5),
    comment: z.string().default(''),
    soreness: z.number().int().min(1).max(5).optional(),
    submittedAt: z.string(),
});
export type StudentFeedback = z.infer<typeof studentFeedbackSchema>;

export const trainingRecordSchema = z.object({
    ...baseEntity,
    bookingId: z.string(),
    studentId: z.string(),
    coachId: z.string(),
    date: z.string(),
    items: z.array(trainingItemSchema).default([]),
    coachNote: z.string().default(''), // 學生可見
    internalNote: z.string().default(''), // 學生不可見（HUB 白名單過濾）
    draft: z.boolean().default(false),
    studentFeedback: studentFeedbackSchema.optional(),
});
export type TrainingRecord = z.infer<typeof trainingRecordSchema>;

/** 簽名存證：不可刪除、不可覆寫（docs/02 §6） */
export const signatureRecordSchema = z.object({
    ...baseEntity,
    bookingId: z.string(),
    studentId: z.string(),
    imageAssetId: z.string(),
    signedAt: z.string(),
    device: z.string().default(''),
    hash: z.string().default(''),
});
export type SignatureRecord = z.infer<typeof signatureRecordSchema>;
