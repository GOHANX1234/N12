import mongoose, { Schema, Document } from 'mongoose';

export const MAX_CREDITS = 1000;

// Admin Schema
export interface IAdmin extends Document {
  username: string;
  password: string;
  createdAt: Date;
}

const AdminSchema = new Schema<IAdmin>({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

// Reseller Schema
export interface IReseller extends Document {
  username: string;
  password: string;
  credits: number;
  referralTokenUsed: string;
  isActive: boolean;
  isBanned: boolean;
  tokenVersion: number;
  createdAt: Date;
}

const ResellerSchema = new Schema<IReseller>({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  credits: { type: Number, default: 0, min: 0, max: MAX_CREDITS },
  referralTokenUsed: { type: String, required: true },
  isActive: { type: Boolean, default: true },
  isBanned: { type: Boolean, default: false },
  tokenVersion: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

// Key Schema
export interface IKey extends Document {
  resellerId: mongoose.Types.ObjectId;
  keyValue: string;
  game: 'FREE_FIRE' | 'BGMI';
  deviceLimit: number;
  expiryDays: number;
  createdAt: Date;
  activatedAt: Date | null;
  expiresAt: Date | null;
  deviceIds: string[];
  isActive: boolean;
  isPaused: boolean;
  pausedAt: Date | null;
}

const KeySchema = new Schema<IKey>({
  resellerId: { type: Schema.Types.ObjectId, ref: 'Reseller', required: true },
  keyValue: { type: String, required: true, unique: true },
  game: { type: String, enum: ['FREE_FIRE', 'BGMI'], required: true },
  deviceLimit: { type: Number, required: true, min: 1, max: 2 },
  expiryDays: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now },
  activatedAt: { type: Date, default: null },
  expiresAt: { type: Date, default: null },
  deviceIds: { type: [String], default: [] },
  isActive: { type: Boolean, default: true },
  isPaused: { type: Boolean, default: false },
  pausedAt: { type: Date, default: null },
});

// Referral Token Schema
export interface IReferralToken extends Document {
  tokenValue: string;
  creditAmount: number;
  createdByAdminId: mongoose.Types.ObjectId;
  used: boolean;
  usedBy: string | null;
  createdAt: Date;
}

const ReferralTokenSchema = new Schema<IReferralToken>({
  tokenValue: { type: String, required: true, unique: true },
  creditAmount: { type: Number, required: true, min: 0, max: MAX_CREDITS },
  createdByAdminId: { type: Schema.Types.ObjectId, ref: 'Admin', required: true },
  used: { type: Boolean, default: false },
  usedBy: { type: String, default: null },
  createdAt: { type: Date, default: Date.now },
});

// User Credential Schema (Username/Password Authentication)
export interface IUserCredential extends Document {
  resellerId: mongoose.Types.ObjectId;
  username: string;
  password: string;
  game: 'FREE_FIRE' | 'BGMI';
  deviceLimit: number;
  expiryDays: number;
  createdAt: Date;
  activatedAt: Date | null;
  expiresAt: Date | null;
  deviceIds: string[];
  isActive: boolean;
  isPaused: boolean;
  pausedAt: Date | null;
}

const UserCredentialSchema = new Schema<IUserCredential>({
  resellerId: { type: Schema.Types.ObjectId, ref: 'Reseller', required: true },
  username: { type: String, required: true },
  password: { type: String, required: true },
  game: { type: String, enum: ['FREE_FIRE', 'BGMI'], required: true },
  deviceLimit: { type: Number, required: true, min: 1, max: 2 },
  expiryDays: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now },
  activatedAt: { type: Date, default: null },
  expiresAt: { type: Date, default: null },
  deviceIds: { type: [String], default: [] },
  isActive: { type: Boolean, default: true },
  isPaused: { type: Boolean, default: false },
  pausedAt: { type: Date, default: null },
});

// Compound unique index on username and game (same username can exist for different games)
UserCredentialSchema.index({ username: 1, game: 1 }, { unique: true });

// Device Registration Schema
export interface IDeviceRegistration extends Document {
  keyId: mongoose.Types.ObjectId;
  credentialId: mongoose.Types.ObjectId;
  deviceId: string;
  registeredAt: Date;
}

const DeviceRegistrationSchema = new Schema<IDeviceRegistration>({
  keyId: { type: Schema.Types.ObjectId, ref: 'Key', required: false },
  credentialId: { type: Schema.Types.ObjectId, ref: 'UserCredential', required: false },
  deviceId: { type: String, required: true },
  registeredAt: { type: Date, default: Date.now },
});

// App Update Schema
export interface IAppUpdate extends Document {
  game: 'FREE_FIRE' | 'BGMI';
  version: string;
  updateUrl: string;
  buttonName: string;
  isActive: boolean;
  changelog: string;
  createdAt: Date;
  updatedAt: Date;
}

const AppUpdateSchema = new Schema<IAppUpdate>({
  game: { type: String, enum: ['FREE_FIRE', 'BGMI'], required: true },
  version: { type: String, required: true },
  updateUrl: { type: String, required: true },
  buttonName: { type: String, default: 'Update' },
  isActive: { type: Boolean, default: true },
  changelog: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Audit Log Schema
export interface IAuditLog extends Document {
  userId: mongoose.Types.ObjectId;
  userType: 'admin' | 'reseller';
  action: string;
  details: string;
  ipAddress: string;
  createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLog>({
  userId: { type: Schema.Types.ObjectId, required: true },
  userType: { type: String, enum: ['admin', 'reseller'], required: true },
  action: { type: String, required: true },
  details: { type: String, default: '' },
  ipAddress: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

// Backup History Schema
export interface IBackupHistory extends Document {
  adminId: mongoose.Types.ObjectId;
  filename: string;
  resellersCount: number;
  keysCount: number;
  tokensCount: number;
  devicesCount: number;
  appUpdatesCount: number;
  fileSize: number;
  createdAt: Date;
}

const BackupHistorySchema = new Schema<IBackupHistory>({
  adminId: { type: Schema.Types.ObjectId, ref: 'Admin', required: true },
  filename: { type: String, required: true },
  resellersCount: { type: Number, default: 0 },
  keysCount: { type: Number, default: 0 },
  tokensCount: { type: Number, default: 0 },
  devicesCount: { type: Number, default: 0 },
  appUpdatesCount: { type: Number, default: 0 },
  fileSize: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

// Create models
export const Admin = mongoose.models.Admin || mongoose.model<IAdmin>('Admin', AdminSchema);
export const Reseller = mongoose.models.Reseller || mongoose.model<IReseller>('Reseller', ResellerSchema);
export const Key = mongoose.models.Key || mongoose.model<IKey>('Key', KeySchema);
export const UserCredential = mongoose.models.UserCredential || mongoose.model<IUserCredential>('UserCredential', UserCredentialSchema);
export const ReferralToken = mongoose.models.ReferralToken || mongoose.model<IReferralToken>('ReferralToken', ReferralTokenSchema);
export const DeviceRegistration = mongoose.models.DeviceRegistration || mongoose.model<IDeviceRegistration>('DeviceRegistration', DeviceRegistrationSchema);
export const AppUpdate = mongoose.models.AppUpdate || mongoose.model<IAppUpdate>('AppUpdate', AppUpdateSchema);
export const AuditLog = mongoose.models.AuditLog || mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);
export const BackupHistory = mongoose.models.BackupHistory || mongoose.model<IBackupHistory>('BackupHistory', BackupHistorySchema);
