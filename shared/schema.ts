import { z } from "zod";

// Admin Schema
export const adminSchema = z.object({
  _id: z.string(),
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  createdAt: z.date().optional(),
});

export const insertAdminSchema = adminSchema.omit({ _id: true, createdAt: true });
export type Admin = z.infer<typeof adminSchema>;
export type InsertAdmin = z.infer<typeof insertAdminSchema>;

// Reseller Schema
export const resellerSchema = z.object({
  _id: z.string(),
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  credits: z.number().default(0),
  referralTokenUsed: z.string(),
  isActive: z.boolean().default(true),
  isBanned: z.boolean().default(false),
  createdAt: z.date().optional(),
});

export const insertResellerSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  referralToken: z.string().min(1, "Referral token is required"),
});

export type Reseller = z.infer<typeof resellerSchema>;
export type InsertReseller = z.infer<typeof insertResellerSchema>;

// Key Schema
export const keySchema = z.object({
  _id: z.string(),
  resellerId: z.string(),
  keyValue: z.string(),
  game: z.enum(["FREE_FIRE", "BGMI"]),
  deviceLimit: z.number().min(1).max(2),
  expiryDays: z.number(),
  createdAt: z.date().optional(),
  activatedAt: z.date().nullable().optional(),
  expiresAt: z.date().nullable().optional(),
  deviceIds: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
  isPaused: z.boolean().default(false),
  pausedAt: z.date().nullable().optional(),
});

export const insertKeySchema = z.object({
  game: z.enum(["FREE_FIRE", "BGMI"]),
  deviceLimit: z.number().min(1).max(2),
  expiryDays: z.number(),
  numberOfKeys: z.number().min(1).max(100).default(1),
  customKey: z.string().optional(),
});

export type Key = z.infer<typeof keySchema>;
export type InsertKey = z.infer<typeof insertKeySchema>;

// User Credential Schema (Username/Password Authentication)
export const userCredentialSchema = z.object({
  _id: z.string(),
  resellerId: z.string(),
  username: z.string(),
  password: z.string(),
  game: z.enum(["FREE_FIRE", "BGMI"]),
  deviceLimit: z.number().min(1).max(2),
  expiryDays: z.number(),
  createdAt: z.date().optional(),
  activatedAt: z.date().nullable().optional(),
  expiresAt: z.date().nullable().optional(),
  deviceIds: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
  isPaused: z.boolean().default(false),
  pausedAt: z.date().nullable().optional(),
});

export const insertUserCredentialSchema = z.object({
  game: z.enum(["FREE_FIRE", "BGMI"]),
  deviceLimit: z.number().min(1).max(2),
  expiryDays: z.number(),
  numberOfCredentials: z.number().min(1).max(100).default(1),
  customUsername: z.string().optional(),
  customPassword: z.string().optional(),
});

export type UserCredential = z.infer<typeof userCredentialSchema>;
export type InsertUserCredential = z.infer<typeof insertUserCredentialSchema>;

// Referral Token Schema
export const referralTokenSchema = z.object({
  _id: z.string(),
  tokenValue: z.string(),
  creditAmount: z.number().min(1),
  createdByAdminId: z.string(),
  used: z.boolean().default(false),
  usedBy: z.string().nullable().optional(),
  createdAt: z.date().optional(),
});

export const insertReferralTokenSchema = z.object({
  creditAmount: z.number().min(1, "Credit amount must be at least 1"),
});

export type ReferralToken = z.infer<typeof referralTokenSchema>;
export type InsertReferralToken = z.infer<typeof insertReferralTokenSchema>;

// Device Registration Schema
export const deviceRegistrationSchema = z.object({
  _id: z.string(),
  keyId: z.string(),
  deviceId: z.string(),
  registeredAt: z.date().optional(),
});

export type DeviceRegistration = z.infer<typeof deviceRegistrationSchema>;

// App Update Schema
export const appUpdateSchema = z.object({
  _id: z.string(),
  game: z.enum(["FREE_FIRE", "BGMI"]),
  version: z.string(),
  updateUrl: z.string().url(),
  buttonName: z.string().default("Update"),
  isActive: z.boolean().default(true),
  changelog: z.string().optional(),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
});

export const insertAppUpdateSchema = appUpdateSchema.omit({ _id: true, createdAt: true, updatedAt: true });
export type AppUpdate = z.infer<typeof appUpdateSchema>;
export type InsertAppUpdate = z.infer<typeof insertAppUpdateSchema>;

// Audit Log Schema
export const auditLogSchema = z.object({
  _id: z.string(),
  userId: z.string(),
  userType: z.enum(["admin", "reseller"]),
  action: z.string(),
  details: z.string().optional(),
  ipAddress: z.string().optional(),
  createdAt: z.date().optional(),
});

export type AuditLog = z.infer<typeof auditLogSchema>;

// Login schemas
export const adminLoginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export const resellerLoginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export type AdminLogin = z.infer<typeof adminLoginSchema>;
export type ResellerLogin = z.infer<typeof resellerLoginSchema>;

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

// Key validation API types
export const keyValidationSchema = z.object({
  key: z.string().min(1, "Key is required"),
  deviceId: z.string().min(1, "Device ID is required"),
  game: z.enum(["FREE_FIRE", "BGMI"]),
});

export type KeyValidation = z.infer<typeof keyValidationSchema>;

// User Credential validation API types
export const credentialValidationSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
  deviceId: z.string().min(1, "Device ID is required"),
  game: z.enum(["FREE_FIRE", "BGMI"]),
});

export type CredentialValidation = z.infer<typeof credentialValidationSchema>;
