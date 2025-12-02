import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { WebSocketServer, WebSocket } from "ws";
import { connectDB } from "./db/mongodb";
import { Admin, Reseller, Key, UserCredential, ReferralToken, DeviceRegistration, AppUpdate, AuditLog, BackupHistory, MAX_CREDITS } from "./db/models";
import { randomBytes } from "crypto";

// Track WebSocket connections by reseller ID
const resellerConnections = new Map<string, Set<WebSocket>>();

// Function to broadcast credential change to all connected clients for a reseller
function broadcastCredentialChange(resellerId: string) {
  const connections = resellerConnections.get(resellerId);
  if (connections) {
    const message = JSON.stringify({ 
      type: "FORCE_LOGOUT", 
      reason: "Credentials changed. Please login again." 
    });
    connections.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(message);
      }
    });
    // Clear all connections for this reseller
    resellerConnections.delete(resellerId);
  }
}

const JWT_SECRET_RAW = process.env.SESSION_SECRET;
if (!JWT_SECRET_RAW) {
  throw new Error("SESSION_SECRET environment variable is required for JWT signing");
}
const JWT_SECRET: string = JWT_SECRET_RAW;

// Middleware to verify admin token
function verifyAdminToken(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; type: string };
    if (decoded.type !== "admin") {
      return res.status(403).json({ success: false, error: "Admin access required" });
    }
    (req as any).adminId = decoded.id;
    next();
  } catch {
    return res.status(401).json({ success: false, error: "Invalid token" });
  }
}

// Middleware to verify reseller token (with tokenVersion check)
async function verifyResellerToken(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; type: string; tokenVersion?: number };
    if (decoded.type !== "reseller") {
      return res.status(403).json({ success: false, error: "Reseller access required" });
    }
    
    // Check if tokenVersion is still valid (for session invalidation)
    const reseller = await Reseller.findById(decoded.id);
    if (!reseller) {
      return res.status(401).json({ success: false, error: "Reseller not found", forceLogout: true });
    }
    
    // If tokenVersion doesn't match, force logout (credentials were changed)
    const expectedVersion = reseller.tokenVersion || 0;
    const tokenVersion = decoded.tokenVersion ?? 0;
    if (tokenVersion !== expectedVersion) {
      return res.status(401).json({ 
        success: false, 
        error: "Session invalidated. Please login again.", 
        forceLogout: true 
      });
    }
    
    (req as any).resellerId = decoded.id;
    next();
  } catch {
    return res.status(401).json({ success: false, error: "Invalid token" });
  }
}

// Generate unique key
function generateKey(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let key = "DXTR-";
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      key += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    if (i < 3) key += "-";
  }
  return key;
}

// Generate referral token
function generateToken(): string {
  return "REF-" + randomBytes(8).toString("hex").toUpperCase();
}

// Generate random username for credentials
function generateUsername(): string {
  const adjectives = ["swift", "bold", "quick", "prime", "elite", "alpha", "omega", "cyber", "turbo", "ultra"];
  const nouns = ["wolf", "hawk", "tiger", "lion", "eagle", "dragon", "knight", "ninja", "ghost", "storm"];
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.floor(Math.random() * 9999).toString().padStart(4, "0");
  return `${adj}${noun}${num}`;
}

// Generate random password for credentials
function generatePassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let password = "";
  for (let i = 0; i < 10; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Connect to MongoDB
  await connectDB();

  // Setup WebSocket server for real-time logout notifications
  const wss = new WebSocketServer({ server: httpServer, path: "/ws/reseller" });
  
  wss.on("connection", (ws, req) => {
    let resellerId: string | null = null;
    
    ws.on("message", async (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        // Client sends token for authentication
        if (data.type === "AUTH" && data.token) {
          try {
            const decoded = jwt.verify(data.token, JWT_SECRET) as { 
              id: string; 
              type: string; 
              tokenVersion?: number 
            };
            
            if (decoded.type === "reseller") {
              // Verify tokenVersion is still valid
              const reseller = await Reseller.findById(decoded.id);
              if (reseller) {
                const expectedVersion = reseller.tokenVersion || 0;
                const tokenVersion = decoded.tokenVersion ?? 0;
                
                if (tokenVersion === expectedVersion) {
                  resellerId = decoded.id;
                  
                  // Add to connections map
                  if (!resellerConnections.has(resellerId)) {
                    resellerConnections.set(resellerId, new Set());
                  }
                  resellerConnections.get(resellerId)?.add(ws);
                  
                  ws.send(JSON.stringify({ type: "AUTH_SUCCESS" }));
                } else {
                  // Token version mismatch - force logout
                  ws.send(JSON.stringify({ 
                    type: "FORCE_LOGOUT", 
                    reason: "Session invalidated. Please login again." 
                  }));
                  ws.close();
                }
              } else {
                ws.send(JSON.stringify({ type: "AUTH_FAILED", error: "Reseller not found" }));
                ws.close();
              }
            }
          } catch (err) {
            ws.send(JSON.stringify({ type: "AUTH_FAILED", error: "Invalid token" }));
            ws.close();
          }
        }
      } catch (err) {
        // Invalid message format
      }
    });
    
    ws.on("close", () => {
      // Remove from connections map
      if (resellerId) {
        const connections = resellerConnections.get(resellerId);
        if (connections) {
          connections.delete(ws);
          if (connections.size === 0) {
            resellerConnections.delete(resellerId);
          }
        }
      }
    });
    
    ws.on("error", () => {
      // Handle errors silently
    });
  });

  // ==================== ADMIN ROUTES ====================

  // Admin Login
  app.post("/api/admin/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ success: false, error: "Username and password are required" });
      }

      const admin = await Admin.findOne({ username });
      if (!admin) {
        return res.status(401).json({ success: false, error: "Invalid username or password" });
      }

      const isValidPassword = await bcrypt.compare(password, admin.password);
      if (!isValidPassword) {
        return res.status(401).json({ success: false, error: "Invalid username or password" });
      }

      const token = jwt.sign({ id: admin._id, type: "admin" }, JWT_SECRET, { expiresIn: "24h" });

      res.json({
        success: true,
        admin: { id: admin._id, username: admin.username },
        token,
      });
    } catch (error) {
      console.error("Admin login error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Admin Stats
  app.get("/api/admin/stats", verifyAdminToken, async (req, res) => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [totalResellers, activeResellers, totalKeys, activeKeys, totalCredentials, activeCredentials, resellersWithCredits, keysToday] = await Promise.all([
        Reseller.countDocuments(),
        Reseller.countDocuments({ isActive: true, isBanned: false }),
        Key.countDocuments(),
        Key.countDocuments({ isActive: true, expiresAt: { $gt: new Date() } }),
        UserCredential.countDocuments(),
        UserCredential.countDocuments({ isActive: true, expiresAt: { $gt: new Date() } }),
        Reseller.aggregate([{ $group: { _id: null, total: { $sum: "$credits" } } }]),
        Key.countDocuments({ createdAt: { $gte: today } }),
      ]);

      res.json({
        totalResellers,
        activeResellers,
        totalKeys,
        activeKeys,
        totalCredentials,
        activeCredentials,
        totalCreditsDistributed: resellersWithCredits[0]?.total || 0,
        keysGeneratedToday: keysToday,
      });
    } catch (error) {
      console.error("Stats error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Get all resellers
  app.get("/api/admin/resellers", verifyAdminToken, async (req, res) => {
    try {
      const resellers = await Reseller.find().sort({ createdAt: -1 });
      
      const resellersWithCounts = await Promise.all(
        resellers.map(async (r) => {
          const [keyCount, credentialCount] = await Promise.all([
            Key.countDocuments({ resellerId: r._id }),
            UserCredential.countDocuments({ resellerId: r._id }),
          ]);
          return {
            _id: r._id,
            username: r.username,
            credits: r.credits,
            isActive: r.isActive,
            isBanned: r.isBanned,
            referralTokenUsed: r.referralTokenUsed,
            createdAt: r.createdAt,
            keyCount,
            credentialCount,
          };
        })
      );

      res.json(resellersWithCounts);
    } catch (error) {
      console.error("Get resellers error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Get reseller's keys
  app.get("/api/admin/resellers/:id/keys", verifyAdminToken, async (req, res) => {
    try {
      const keys = await Key.find({ resellerId: req.params.id }).sort({ createdAt: -1 }).limit(20);
      res.json(keys);
    } catch (error) {
      console.error("Get reseller keys error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Add credits to reseller
  app.post("/api/admin/resellers/:id/credits", verifyAdminToken, async (req, res) => {
    try {
      const { amount } = req.body;
      
      if (!amount || amount < 1) {
        return res.status(400).json({ success: false, error: "Invalid amount" });
      }

      const reseller = await Reseller.findById(req.params.id);
      if (!reseller) {
        return res.status(404).json({ success: false, error: "Reseller not found" });
      }

      if (reseller.credits >= MAX_CREDITS) {
        return res.status(400).json({ 
          success: false, 
          error: `Reseller already has maximum credits (${MAX_CREDITS}). Cannot add more credits.`,
          currentCredits: reseller.credits,
          maxCredits: MAX_CREDITS
        });
      }

      const newCredits = reseller.credits + amount;
      if (newCredits > MAX_CREDITS) {
        const allowedAmount = MAX_CREDITS - reseller.credits;
        return res.status(400).json({ 
          success: false, 
          error: `Cannot add ${amount} credits. Reseller has ${reseller.credits} credits. Maximum allowed is ${MAX_CREDITS}. You can add up to ${allowedAmount} credits.`,
          currentCredits: reseller.credits,
          maxCredits: MAX_CREDITS,
          allowedAmount
        });
      }

      // Atomic update with conditional filter to prevent race conditions
      // Only update if current credits + amount <= MAX_CREDITS
      const updatedReseller = await Reseller.findOneAndUpdate(
        { 
          _id: req.params.id,
          $expr: { $lte: [{ $add: ["$credits", amount] }, MAX_CREDITS] }
        },
        { $inc: { credits: amount } },
        { new: true, runValidators: true }
      );

      if (!updatedReseller) {
        // Re-check the current state to provide accurate error message
        const currentReseller = await Reseller.findById(req.params.id);
        const currentCredits = currentReseller?.credits || 0;
        const allowedAmount = Math.max(0, MAX_CREDITS - currentCredits);
        return res.status(400).json({ 
          success: false, 
          error: `Credit limit would be exceeded. Current: ${currentCredits}/${MAX_CREDITS}. You can add up to ${allowedAmount} credits.`,
          currentCredits,
          maxCredits: MAX_CREDITS,
          allowedAmount
        });
      }

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "add_credits",
        details: `Added ${amount} credits to ${reseller.username}. Previous: ${reseller.credits}, New: ${updatedReseller.credits}`,
      });

      res.json({ success: true, credits: updatedReseller.credits });
    } catch (error) {
      console.error("Add credits error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Ban/Unban reseller
  app.post("/api/admin/resellers/:id/ban", verifyAdminToken, async (req, res) => {
    try {
      const { ban } = req.body;

      const reseller = await Reseller.findByIdAndUpdate(
        req.params.id,
        { isBanned: ban },
        { new: true }
      );

      if (!reseller) {
        return res.status(404).json({ success: false, error: "Reseller not found" });
      }

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: ban ? "ban_reseller" : "unban_reseller",
        details: `${ban ? "Banned" : "Unbanned"} reseller ${reseller.username}`,
      });

      res.json({ success: true, isBanned: reseller.isBanned });
    } catch (error) {
      console.error("Ban reseller error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Deduct credits from reseller
  app.post("/api/admin/resellers/:id/deduct-credits", verifyAdminToken, async (req, res) => {
    try {
      const { amount } = req.body;
      
      if (!amount || amount < 1) {
        return res.status(400).json({ success: false, error: "Invalid amount" });
      }

      const reseller = await Reseller.findById(req.params.id);
      if (!reseller) {
        return res.status(404).json({ success: false, error: "Reseller not found" });
      }

      if (reseller.credits < amount) {
        return res.status(400).json({ 
          success: false, 
          error: `Insufficient credits. Reseller has ${reseller.credits} credits.` 
        });
      }

      const updatedReseller = await Reseller.findByIdAndUpdate(
        req.params.id,
        { $inc: { credits: -amount } },
        { new: true }
      );

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "deduct_credits",
        details: `Deducted ${amount} credits from ${reseller.username}. Previous: ${reseller.credits}, New: ${updatedReseller?.credits}`,
      });

      res.json({ success: true, credits: updatedReseller?.credits || 0 });
    } catch (error) {
      console.error("Deduct credits error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Get all keys for a specific reseller (admin)
  app.get("/api/admin/resellers/:id/all-keys", verifyAdminToken, async (req, res) => {
    try {
      const keys = await Key.find({ resellerId: req.params.id }).sort({ createdAt: -1 });
      res.json(keys);
    } catch (error) {
      console.error("Get all reseller keys error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Admin reset single key for a reseller
  app.post("/api/admin/resellers/:resellerId/keys/:keyId/reset", verifyAdminToken, async (req, res) => {
    try {
      const { resellerId, keyId } = req.params;

      const key = await Key.findOne({ _id: keyId, resellerId });
      if (!key) {
        return res.status(404).json({ success: false, error: "Key not found" });
      }

      const devicesRemoved = key.deviceIds.length;
      await Key.findByIdAndUpdate(keyId, { deviceIds: [] });
      await DeviceRegistration.deleteMany({ keyId });

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "admin_reset_key",
        details: `Admin reset key ${key.keyValue} - cleared ${devicesRemoved} device(s)`,
      });

      res.json({ success: true, devicesRemoved });
    } catch (error) {
      console.error("Admin reset key error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Admin reset all keys for a reseller
  app.post("/api/admin/resellers/:resellerId/keys/reset-all", verifyAdminToken, async (req, res) => {
    try {
      const { resellerId } = req.params;

      const keysWithDevices = await Key.find({ 
        resellerId, 
        deviceIds: { $exists: true, $not: { $size: 0 } } 
      });

      const totalKeysReset = keysWithDevices.length;
      const totalDevicesRemoved = keysWithDevices.reduce((sum, key) => sum + key.deviceIds.length, 0);

      await Key.updateMany({ resellerId }, { deviceIds: [] });

      const keyIds = await Key.find({ resellerId }).select('_id');
      await DeviceRegistration.deleteMany({ keyId: { $in: keyIds.map(k => k._id) } });

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "admin_reset_all_keys",
        details: `Admin reset all keys for reseller - cleared ${totalKeysReset} key(s), ${totalDevicesRemoved} device(s) total`,
      });

      res.json({ success: true, keysReset: totalKeysReset, devicesRemoved: totalDevicesRemoved });
    } catch (error) {
      console.error("Admin reset all keys error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Admin pause single key for a reseller
  app.post("/api/admin/resellers/:resellerId/keys/:keyId/pause", verifyAdminToken, async (req, res) => {
    try {
      const { resellerId, keyId } = req.params;

      const key = await Key.findOne({ _id: keyId, resellerId });
      if (!key) {
        return res.status(404).json({ success: false, error: "Key not found" });
      }

      if (key.isPaused) {
        return res.status(400).json({ success: false, error: "Key is already paused" });
      }

      await Key.findByIdAndUpdate(keyId, { isPaused: true, pausedAt: new Date() });

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "admin_pause_key",
        details: `Admin paused key ${key.keyValue}`,
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Admin pause key error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Admin unpause single key for a reseller
  app.post("/api/admin/resellers/:resellerId/keys/:keyId/unpause", verifyAdminToken, async (req, res) => {
    try {
      const { resellerId, keyId } = req.params;

      const key = await Key.findOne({ _id: keyId, resellerId });
      if (!key) {
        return res.status(404).json({ success: false, error: "Key not found" });
      }

      if (!key.isPaused) {
        return res.status(400).json({ success: false, error: "Key is not paused" });
      }

      let daysAdded = 0;
      if (key.pausedAt && key.expiresAt) {
        const pauseDuration = Date.now() - new Date(key.pausedAt).getTime();
        daysAdded = Math.ceil(pauseDuration / (1000 * 60 * 60 * 24));
        
        const newExpiryDate = new Date(key.expiresAt);
        newExpiryDate.setTime(newExpiryDate.getTime() + pauseDuration);
        
        await Key.findByIdAndUpdate(keyId, { 
          isPaused: false,
          pausedAt: null,
          expiresAt: newExpiryDate,
        });
      } else {
        await Key.findByIdAndUpdate(keyId, { isPaused: false, pausedAt: null });
      }

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "admin_unpause_key",
        details: `Admin unpaused key ${key.keyValue}${daysAdded > 0 ? ` - added ${daysAdded} day(s) back to expiry` : ''}`,
      });

      res.json({ success: true, daysAdded });
    } catch (error) {
      console.error("Admin unpause key error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Admin pause all keys for a reseller
  app.post("/api/admin/resellers/:resellerId/keys/pause-all", verifyAdminToken, async (req, res) => {
    try {
      const { resellerId } = req.params;

      const activeKeys = await Key.find({ resellerId, isPaused: { $ne: true } });
      const totalKeysPaused = activeKeys.length;

      if (totalKeysPaused === 0) {
        return res.status(400).json({ success: false, error: "No active keys to pause" });
      }

      await Key.updateMany(
        { resellerId, isPaused: { $ne: true } },
        { isPaused: true, pausedAt: new Date() }
      );

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "admin_pause_all_keys",
        details: `Admin paused ${totalKeysPaused} key(s) for reseller`,
      });

      res.json({ success: true, keysPaused: totalKeysPaused });
    } catch (error) {
      console.error("Admin pause all keys error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Admin unpause all keys for a reseller
  app.post("/api/admin/resellers/:resellerId/keys/unpause-all", verifyAdminToken, async (req, res) => {
    try {
      const { resellerId } = req.params;

      const pausedKeys = await Key.find({ resellerId, isPaused: true });
      const totalKeysUnpaused = pausedKeys.length;

      if (totalKeysUnpaused === 0) {
        return res.status(400).json({ success: false, error: "No paused keys to unpause" });
      }

      for (const key of pausedKeys) {
        if (key.pausedAt && key.expiresAt) {
          const pauseDuration = Date.now() - new Date(key.pausedAt).getTime();
          const newExpiryDate = new Date(key.expiresAt);
          newExpiryDate.setTime(newExpiryDate.getTime() + pauseDuration);
          
          await Key.findByIdAndUpdate(key._id, { 
            isPaused: false,
            pausedAt: null,
            expiresAt: newExpiryDate,
          });
        } else {
          await Key.findByIdAndUpdate(key._id, { isPaused: false, pausedAt: null });
        }
      }

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "admin_unpause_all_keys",
        details: `Admin unpaused ${totalKeysUnpaused} key(s) for reseller`,
      });

      res.json({ success: true, keysUnpaused: totalKeysUnpaused });
    } catch (error) {
      console.error("Admin unpause all keys error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Admin delete single key for a reseller
  app.delete("/api/admin/resellers/:resellerId/keys/:keyId", verifyAdminToken, async (req, res) => {
    try {
      const { resellerId, keyId } = req.params;

      const key = await Key.findOne({ _id: keyId, resellerId });
      if (!key) {
        return res.status(404).json({ success: false, error: "Key not found" });
      }

      await Key.findByIdAndDelete(keyId);
      await DeviceRegistration.deleteMany({ keyId });

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "admin_delete_key",
        details: `Admin deleted key ${key.keyValue}`,
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Admin delete key error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Admin delete all keys for a reseller
  app.delete("/api/admin/resellers/:resellerId/keys", verifyAdminToken, async (req, res) => {
    try {
      const { resellerId } = req.params;

      const keys = await Key.find({ resellerId });
      const totalKeysDeleted = keys.length;

      if (totalKeysDeleted === 0) {
        return res.status(400).json({ success: false, error: "No keys to delete" });
      }

      const keyIds = keys.map(k => k._id);
      await Key.deleteMany({ resellerId });
      await DeviceRegistration.deleteMany({ keyId: { $in: keyIds } });

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "admin_delete_all_keys",
        details: `Admin deleted ${totalKeysDeleted} key(s) for reseller`,
      });

      res.json({ success: true, keysDeleted: totalKeysDeleted });
    } catch (error) {
      console.error("Admin delete all keys error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // ======================
  // ADMIN CREDENTIAL MANAGEMENT ROUTES
  // ======================

  // Get reseller's credentials
  app.get("/api/admin/resellers/:id/credentials", verifyAdminToken, async (req, res) => {
    try {
      const credentials = await UserCredential.find({ resellerId: req.params.id }).sort({ createdAt: -1 }).limit(20);
      res.json(credentials);
    } catch (error) {
      console.error("Get reseller credentials error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Get all credentials for a specific reseller (admin)
  app.get("/api/admin/resellers/:id/all-credentials", verifyAdminToken, async (req, res) => {
    try {
      const credentials = await UserCredential.find({ resellerId: req.params.id }).sort({ createdAt: -1 });
      res.json(credentials);
    } catch (error) {
      console.error("Get all reseller credentials error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Admin reset single credential for a reseller
  app.post("/api/admin/resellers/:resellerId/credentials/:credentialId/reset", verifyAdminToken, async (req, res) => {
    try {
      const { resellerId, credentialId } = req.params;

      const credential = await UserCredential.findOne({ _id: credentialId, resellerId });
      if (!credential) {
        return res.status(404).json({ success: false, error: "Credential not found" });
      }

      const devicesRemoved = credential.deviceIds.length;
      await UserCredential.findByIdAndUpdate(credentialId, { deviceIds: [] });

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "admin_reset_credential",
        details: `Admin reset credential ${credential.username} - cleared ${devicesRemoved} device(s)`,
      });

      res.json({ success: true, devicesRemoved });
    } catch (error) {
      console.error("Admin reset credential error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Admin reset all credentials for a reseller
  app.post("/api/admin/resellers/:resellerId/credentials/reset-all", verifyAdminToken, async (req, res) => {
    try {
      const { resellerId } = req.params;

      const credsWithDevices = await UserCredential.find({ 
        resellerId, 
        deviceIds: { $exists: true, $not: { $size: 0 } } 
      });

      const totalCredsReset = credsWithDevices.length;
      const totalDevicesRemoved = credsWithDevices.reduce((sum, cred) => sum + cred.deviceIds.length, 0);

      await UserCredential.updateMany({ resellerId }, { deviceIds: [] });

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "admin_reset_all_credentials",
        details: `Admin reset all credentials - ${totalCredsReset} credential(s), ${totalDevicesRemoved} device(s) cleared`,
      });

      res.json({ success: true, credentialsReset: totalCredsReset, devicesRemoved: totalDevicesRemoved });
    } catch (error) {
      console.error("Admin reset all credentials error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Admin pause single credential for a reseller
  app.post("/api/admin/resellers/:resellerId/credentials/:credentialId/pause", verifyAdminToken, async (req, res) => {
    try {
      const { resellerId, credentialId } = req.params;

      const credential = await UserCredential.findOne({ _id: credentialId, resellerId });
      if (!credential) {
        return res.status(404).json({ success: false, error: "Credential not found" });
      }

      if (credential.isPaused) {
        return res.status(400).json({ success: false, error: "Credential is already paused" });
      }

      await UserCredential.findByIdAndUpdate(credentialId, { 
        isPaused: true,
        pausedAt: new Date()
      });

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "admin_pause_credential",
        details: `Admin paused credential ${credential.username}`,
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Admin pause credential error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Admin unpause single credential for a reseller
  app.post("/api/admin/resellers/:resellerId/credentials/:credentialId/unpause", verifyAdminToken, async (req, res) => {
    try {
      const { resellerId, credentialId } = req.params;

      const credential = await UserCredential.findOne({ _id: credentialId, resellerId });
      if (!credential) {
        return res.status(404).json({ success: false, error: "Credential not found" });
      }

      if (!credential.isPaused) {
        return res.status(400).json({ success: false, error: "Credential is not paused" });
      }

      let daysAdded = 0;
      if (credential.pausedAt && credential.expiresAt) {
        const pausedTime = new Date().getTime() - credential.pausedAt.getTime();
        daysAdded = Math.ceil(pausedTime / (1000 * 60 * 60 * 24));
        const newExpiry = new Date(credential.expiresAt.getTime() + pausedTime);
        await UserCredential.findByIdAndUpdate(credentialId, { 
          isPaused: false,
          pausedAt: null,
          expiresAt: newExpiry
        });
      } else {
        await UserCredential.findByIdAndUpdate(credentialId, { 
          isPaused: false,
          pausedAt: null
        });
      }

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "admin_unpause_credential",
        details: `Admin unpaused credential ${credential.username} - added ${daysAdded} days`,
      });

      res.json({ success: true, daysAdded });
    } catch (error) {
      console.error("Admin unpause credential error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Admin pause all credentials for a reseller
  app.post("/api/admin/resellers/:resellerId/credentials/pause-all", verifyAdminToken, async (req, res) => {
    try {
      const { resellerId } = req.params;

      const result = await UserCredential.updateMany(
        { resellerId, isPaused: false },
        { isPaused: true, pausedAt: new Date() }
      );

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "admin_pause_all_credentials",
        details: `Admin paused all credentials - ${result.modifiedCount} credential(s) paused`,
      });

      res.json({ success: true, credentialsPaused: result.modifiedCount });
    } catch (error) {
      console.error("Admin pause all credentials error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Admin unpause all credentials for a reseller
  app.post("/api/admin/resellers/:resellerId/credentials/unpause-all", verifyAdminToken, async (req, res) => {
    try {
      const { resellerId } = req.params;

      const pausedCreds = await UserCredential.find({ resellerId, isPaused: true });
      let totalDaysAdded = 0;

      for (const cred of pausedCreds) {
        if (cred.pausedAt && cred.expiresAt) {
          const pausedTime = new Date().getTime() - cred.pausedAt.getTime();
          const daysToAdd = Math.ceil(pausedTime / (1000 * 60 * 60 * 24));
          totalDaysAdded += daysToAdd;
          const newExpiry = new Date(cred.expiresAt.getTime() + pausedTime);
          await UserCredential.findByIdAndUpdate(cred._id, { 
            isPaused: false,
            pausedAt: null,
            expiresAt: newExpiry
          });
        } else {
          await UserCredential.findByIdAndUpdate(cred._id, { 
            isPaused: false,
            pausedAt: null
          });
        }
      }

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "admin_unpause_all_credentials",
        details: `Admin unpaused all credentials - ${pausedCreds.length} credential(s) unpaused`,
      });

      res.json({ success: true, credentialsUnpaused: pausedCreds.length });
    } catch (error) {
      console.error("Admin unpause all credentials error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Admin delete single credential for a reseller
  app.delete("/api/admin/resellers/:resellerId/credentials/:credentialId", verifyAdminToken, async (req, res) => {
    try {
      const { resellerId, credentialId } = req.params;

      const credential = await UserCredential.findOne({ _id: credentialId, resellerId });
      if (!credential) {
        return res.status(404).json({ success: false, error: "Credential not found" });
      }

      await UserCredential.findByIdAndDelete(credentialId);

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "admin_delete_credential",
        details: `Admin deleted credential ${credential.username}`,
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Admin delete credential error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Admin delete all credentials for a reseller
  app.delete("/api/admin/resellers/:resellerId/credentials", verifyAdminToken, async (req, res) => {
    try {
      const { resellerId } = req.params;

      const credentials = await UserCredential.find({ resellerId });
      const totalCredsDeleted = credentials.length;

      if (totalCredsDeleted === 0) {
        return res.status(400).json({ success: false, error: "No credentials to delete" });
      }

      await UserCredential.deleteMany({ resellerId });

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "admin_delete_all_credentials",
        details: `Admin deleted ${totalCredsDeleted} credential(s) for reseller`,
      });

      res.json({ success: true, credentialsDeleted: totalCredsDeleted });
    } catch (error) {
      console.error("Admin delete all credentials error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Get referral tokens
  app.get("/api/admin/tokens", verifyAdminToken, async (req, res) => {
    try {
      const tokens = await ReferralToken.find().sort({ createdAt: -1 });
      res.json(tokens);
    } catch (error) {
      console.error("Get tokens error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Create referral token
  app.post("/api/admin/tokens", verifyAdminToken, async (req, res) => {
    try {
      // Credit amount is optional, defaults to 0
      const rawCreditAmount = req.body.creditAmount;
      let creditAmount = 0;
      
      if (rawCreditAmount !== undefined && rawCreditAmount !== null && rawCreditAmount !== '') {
        if (typeof rawCreditAmount === 'number') {
          creditAmount = Math.floor(rawCreditAmount);
        } else if (typeof rawCreditAmount === 'string') {
          const parsed = parseInt(rawCreditAmount.trim(), 10);
          if (isNaN(parsed)) {
            return res.status(400).json({ success: false, error: "Invalid credit amount" });
          }
          creditAmount = parsed;
        } else {
          return res.status(400).json({ success: false, error: "Invalid credit amount" });
        }
      }

      if (creditAmount < 0) {
        return res.status(400).json({ success: false, error: "Credit amount cannot be negative" });
      }

      if (creditAmount > MAX_CREDITS) {
        return res.status(400).json({ 
          success: false, 
          error: `Credit amount cannot exceed ${MAX_CREDITS}. Maximum allowed is ${MAX_CREDITS} credits.`,
          maxCredits: MAX_CREDITS
        });
      }

      const token = await ReferralToken.create({
        tokenValue: generateToken(),
        creditAmount,
        createdByAdminId: (req as any).adminId,
      });

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "create_token",
        details: `Created referral token with ${creditAmount} credits`,
      });

      res.json({ success: true, token });
    } catch (error) {
      console.error("Create token error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Delete unused referral token
  app.delete("/api/admin/tokens/:id", verifyAdminToken, async (req, res) => {
    try {
      // Use findOneAndDelete with used:false condition to prevent race conditions
      const token = await ReferralToken.findOneAndDelete({
        _id: req.params.id,
        used: false
      });
      
      if (!token) {
        // Check if token exists but is used, or doesn't exist at all
        const existingToken = await ReferralToken.findById(req.params.id);
        if (existingToken && existingToken.used) {
          return res.status(400).json({ success: false, error: "Cannot delete used tokens" });
        }
        return res.status(404).json({ success: false, error: "Token not found" });
      }

      // Log the audit entry after successful deletion
      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "delete_token",
        details: `Deleted unused referral token with ${token.creditAmount} credits`,
        ipAddress: req.ip || req.headers['x-forwarded-for'] || 'unknown',
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Delete token error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Get app updates
  app.get("/api/admin/updates", verifyAdminToken, async (req, res) => {
    try {
      const updates = await AppUpdate.find().sort({ createdAt: -1 });
      res.json(updates);
    } catch (error) {
      console.error("Get updates error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Create app update
  app.post("/api/admin/updates", verifyAdminToken, async (req, res) => {
    try {
      const { game, version, updateUrl, buttonName, isActive, changelog } = req.body;

      const update = await AppUpdate.create({
        game,
        version,
        updateUrl,
        buttonName: buttonName || "Update",
        isActive: isActive !== undefined ? isActive : true,
        changelog: changelog || "",
      });

      // Log the audit entry
      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "create_update",
        details: `Created ${game} app update v${version} (${isActive ? 'Active' : 'Inactive'})`,
        ipAddress: req.ip || req.headers['x-forwarded-for'] || 'unknown',
      });

      res.json({ success: true, update });
    } catch (error) {
      console.error("Create update error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Edit app update
  app.put("/api/admin/updates/:id", verifyAdminToken, async (req, res) => {
    try {
      const { game, version, updateUrl, buttonName, isActive, changelog } = req.body;

      const update = await AppUpdate.findByIdAndUpdate(
        req.params.id,
        {
          game,
          version,
          updateUrl,
          buttonName: buttonName || "Update",
          isActive: isActive !== undefined ? isActive : true,
          changelog: changelog || "",
          updatedAt: new Date(),
        },
        { new: true }
      );

      if (!update) {
        return res.status(404).json({ success: false, error: "Update not found" });
      }

      // Log the audit entry
      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "edit_update",
        details: `Edited ${game} app update v${version} (${isActive ? 'Active' : 'Inactive'})`,
        ipAddress: req.ip || req.headers['x-forwarded-for'] || 'unknown',
      });

      res.json({ success: true, update });
    } catch (error) {
      console.error("Edit update error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Delete app update
  app.delete("/api/admin/updates/:id", verifyAdminToken, async (req, res) => {
    try {
      const update = await AppUpdate.findByIdAndDelete(req.params.id);
      
      if (update) {
        // Log the audit entry
        await AuditLog.create({
          userId: (req as any).adminId,
          userType: "admin",
          action: "delete_update",
          details: `Deleted ${update.game} app update v${update.version}`,
          ipAddress: req.ip || req.headers['x-forwarded-for'] || 'unknown',
        });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Delete update error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Database backup
  app.get("/api/admin/backup", verifyAdminToken, async (req, res) => {
    try {
      const [admins, resellers, keys, referralTokens, appUpdates, deviceRegistrations] = await Promise.all([
        Admin.find().select("-password"),
        Reseller.find().select("-password"),
        Key.find(),
        ReferralToken.find(),
        AppUpdate.find(),
        DeviceRegistration.find(),
      ]);

      const backupData = {
        admins,
        resellers,
        keys,
        referralTokens,
        appUpdates,
        deviceRegistrations,
        exportedAt: new Date().toISOString(),
      };

      const filename = `xzodmod-backup-${new Date().toISOString().split("T")[0]}.json`;
      const fileSize = Buffer.byteLength(JSON.stringify(backupData, null, 2), 'utf8');

      await BackupHistory.create({
        adminId: (req as any).adminId,
        filename,
        resellersCount: resellers.length,
        keysCount: keys.length,
        tokensCount: referralTokens.length,
        devicesCount: deviceRegistrations.length,
        appUpdatesCount: appUpdates.length,
        fileSize,
      });

      await AuditLog.create({
        userId: (req as any).adminId,
        userType: "admin",
        action: "database_backup",
        details: `Created database backup: ${resellers.length} resellers, ${keys.length} keys, ${referralTokens.length} tokens, ${deviceRegistrations.length} devices`,
        ipAddress: req.ip || req.socket?.remoteAddress || "",
      });

      res.json(backupData);
    } catch (error) {
      console.error("Backup error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Get backup history
  app.get("/api/admin/backup/history", verifyAdminToken, async (req, res) => {
    try {
      const backups = await BackupHistory.find().sort({ createdAt: -1 }).limit(50);
      res.json({ success: true, backups });
    } catch (error) {
      console.error("Get backup history error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Get audit logs
  app.get("/api/admin/logs", verifyAdminToken, async (req, res) => {
    try {
      const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100);
      res.json({ success: true, logs });
    } catch (error) {
      console.error("Get logs error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Get recent audit logs (for overview page)
  app.get("/api/admin/logs/recent", verifyAdminToken, async (req, res) => {
    try {
      const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(5);
      res.json({ success: true, logs });
    } catch (error) {
      console.error("Get recent logs error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // ==================== RESELLER ROUTES ====================

  // Reseller Register
  app.post("/api/reseller/register", async (req, res) => {
    try {
      const { username, password, referralToken } = req.body;

      if (!username || !password || !referralToken) {
        return res.status(400).json({ success: false, error: "All fields are required" });
      }

      if (username.length < 3) {
        return res.status(400).json({ success: false, error: "Username must be at least 3 characters" });
      }

      if (password.length < 6) {
        return res.status(400).json({ success: false, error: "Password must be at least 6 characters" });
      }

      // Check if username exists
      const existingReseller = await Reseller.findOne({ username });
      if (existingReseller) {
        return res.status(400).json({ success: false, error: "Username already taken" });
      }

      // Validate referral token
      const token = await ReferralToken.findOne({ tokenValue: referralToken, used: false });
      if (!token) {
        return res.status(400).json({ success: false, error: "Invalid or already used referral token" });
      }

      // Cap credits to MAX_CREDITS (handles legacy tokens that might exceed limit)
      const creditsToAssign = Math.min(token.creditAmount, MAX_CREDITS);

      // Create reseller
      const hashedPassword = await bcrypt.hash(password, 10);
      const reseller = await Reseller.create({
        username,
        password: hashedPassword,
        credits: creditsToAssign,
        referralTokenUsed: referralToken,
      });

      // Mark token as used
      await ReferralToken.findByIdAndUpdate(token._id, { used: true, usedBy: username });

      res.json({
        success: true,
        message: "Registration successful",
        credits: token.creditAmount,
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Reseller Login
  app.post("/api/reseller/login", async (req, res) => {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({ success: false, error: "Username and password are required" });
      }

      const reseller = await Reseller.findOne({ username });
      if (!reseller) {
        return res.status(401).json({ success: false, error: "Invalid username or password" });
      }

      const isValidPassword = await bcrypt.compare(password, reseller.password);
      if (!isValidPassword) {
        return res.status(401).json({ success: false, error: "Invalid username or password" });
      }

      if (reseller.isBanned) {
        return res.status(403).json({ success: false, error: "Your account has been suspended" });
      }

      // Include tokenVersion in JWT for session invalidation
      const tokenVersion = reseller.tokenVersion || 0;
      const token = jwt.sign(
        { id: reseller._id, type: "reseller", tokenVersion }, 
        JWT_SECRET, 
        { expiresIn: "24h" }
      );

      res.json({
        success: true,
        reseller: {
          id: reseller._id,
          username: reseller.username,
          credits: reseller.credits,
          isActive: reseller.isActive,
          isBanned: reseller.isBanned,
        },
        token,
      });
    } catch (error) {
      console.error("Reseller login error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Reseller Profile - Get profile details
  app.get("/api/reseller/profile", verifyResellerToken, async (req, res) => {
    try {
      const resellerId = (req as any).resellerId;
      const reseller = await Reseller.findById(resellerId);
      
      if (!reseller) {
        return res.status(404).json({ success: false, error: "Reseller not found" });
      }

      res.json({
        success: true,
        profile: {
          id: reseller._id,
          username: reseller.username,
          credits: reseller.credits,
          referralTokenUsed: reseller.referralTokenUsed,
          createdAt: reseller.createdAt,
          isActive: reseller.isActive,
          isBanned: reseller.isBanned,
        },
      });
    } catch (error) {
      console.error("Get profile error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Reseller Profile - Change Username
  app.post("/api/reseller/profile/change-username", verifyResellerToken, async (req, res) => {
    try {
      const resellerId = (req as any).resellerId;
      const { currentPassword, newUsername } = req.body;

      if (!currentPassword || !newUsername) {
        return res.status(400).json({ success: false, error: "Current password and new username are required" });
      }

      if (newUsername.length < 3) {
        return res.status(400).json({ success: false, error: "Username must be at least 3 characters" });
      }

      const reseller = await Reseller.findById(resellerId);
      if (!reseller) {
        return res.status(404).json({ success: false, error: "Reseller not found" });
      }

      // Verify current password
      const isValidPassword = await bcrypt.compare(currentPassword, reseller.password);
      if (!isValidPassword) {
        return res.status(401).json({ success: false, error: "Current password is incorrect" });
      }

      // Check if new username already exists
      const existingReseller = await Reseller.findOne({ username: newUsername });
      if (existingReseller && existingReseller._id.toString() !== resellerId) {
        return res.status(400).json({ success: false, error: "Username already taken" });
      }

      const oldUsername = reseller.username;

      // Update username and increment tokenVersion to invalidate all sessions
      await Reseller.findByIdAndUpdate(resellerId, { 
        username: newUsername,
        $inc: { tokenVersion: 1 }
      });

      // Notify all connected clients about the credential change
      broadcastCredentialChange(resellerId);

      await AuditLog.create({
        userId: resellerId,
        userType: "reseller",
        action: "change_username",
        details: `Changed username from "${oldUsername}" to "${newUsername}"`,
      });

      res.json({ 
        success: true, 
        message: "Username changed successfully. Please login again with your new username.",
        forceLogout: true
      });
    } catch (error) {
      console.error("Change username error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Reseller Profile - Change Password
  app.post("/api/reseller/profile/change-password", verifyResellerToken, async (req, res) => {
    try {
      const resellerId = (req as any).resellerId;
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({ success: false, error: "Current password and new password are required" });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ success: false, error: "New password must be at least 6 characters" });
      }

      const reseller = await Reseller.findById(resellerId);
      if (!reseller) {
        return res.status(404).json({ success: false, error: "Reseller not found" });
      }

      // Verify current password
      const isValidPassword = await bcrypt.compare(currentPassword, reseller.password);
      if (!isValidPassword) {
        return res.status(401).json({ success: false, error: "Current password is incorrect" });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      // Update password and increment tokenVersion to invalidate all sessions
      await Reseller.findByIdAndUpdate(resellerId, { 
        password: hashedPassword,
        $inc: { tokenVersion: 1 }
      });

      // Notify all connected clients about the credential change
      broadcastCredentialChange(resellerId);

      await AuditLog.create({
        userId: resellerId,
        userType: "reseller",
        action: "change_password",
        details: `Password changed for account ${reseller.username}`,
      });

      res.json({ 
        success: true, 
        message: "Password changed successfully. Please login again with your new password.",
        forceLogout: true
      });
    } catch (error) {
      console.error("Change password error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Reseller Stats
  app.get("/api/reseller/stats", verifyResellerToken, async (req, res) => {
    try {
      const resellerId = (req as any).resellerId;
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const reseller = await Reseller.findById(resellerId);
      if (!reseller) {
        return res.status(404).json({ success: false, error: "Reseller not found" });
      }

      if (reseller.isBanned) {
        return res.json({ isBanned: true });
      }

      const [totalKeys, activeKeys, expiredKeys, keysToday, totalCredentials, activeCredentials, expiredCredentials] = await Promise.all([
        Key.countDocuments({ resellerId }),
        Key.countDocuments({ resellerId, isActive: true, $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] }),
        Key.countDocuments({ resellerId, expiresAt: { $lte: new Date() } }),
        Key.countDocuments({ resellerId, createdAt: { $gte: today } }),
        UserCredential.countDocuments({ resellerId }),
        UserCredential.countDocuments({ resellerId, isActive: true, $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] }),
        UserCredential.countDocuments({ resellerId, expiresAt: { $lte: new Date() } }),
      ]);

      res.json({
        credits: reseller.credits,
        totalKeys,
        activeKeys,
        expiredKeys,
        keysGeneratedToday: keysToday,
        totalCredentials,
        activeCredentials,
        expiredCredentials,
        isBanned: reseller.isBanned,
      });
    } catch (error) {
      console.error("Reseller stats error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Get reseller credits
  app.get("/api/reseller/credits", verifyResellerToken, async (req, res) => {
    try {
      const reseller = await Reseller.findById((req as any).resellerId);
      if (!reseller) {
        return res.status(404).json({ success: false, error: "Reseller not found" });
      }
      res.json({ credits: reseller.credits });
    } catch (error) {
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Generate keys
  app.post("/api/reseller/keys/generate", verifyResellerToken, async (req, res) => {
    try {
      const resellerId = (req as any).resellerId;
      const { game, deviceLimit, expiryDays, numberOfKeys = 1, customKey } = req.body;

      if (!game || !deviceLimit || !expiryDays) {
        return res.status(400).json({ success: false, error: "Missing required fields" });
      }

      const reseller = await Reseller.findById(resellerId);
      if (!reseller) {
        return res.status(404).json({ success: false, error: "Reseller not found" });
      }

      if (reseller.isBanned) {
        return res.status(403).json({ success: false, error: "Account suspended" });
      }

      const keysToGenerate = Math.min(numberOfKeys, 100);
      
      if (reseller.credits < keysToGenerate) {
        return res.status(400).json({ 
          success: false, 
          error: `Insufficient credits. You need ${keysToGenerate} credits but have ${reseller.credits}` 
        });
      }

      const generatedKeys = [];

      for (let i = 0; i < keysToGenerate; i++) {
        const keyValue = (customKey && keysToGenerate === 1) ? customKey : generateKey();
        
        // Check if key already exists
        const existingKey = await Key.findOne({ keyValue });
        if (existingKey) {
          return res.status(400).json({ success: false, error: `Key "${keyValue}" already exists` });
        }

        const key = await Key.create({
          resellerId,
          keyValue,
          game,
          deviceLimit,
          expiryDays,
        });

        generatedKeys.push({
          keyValue: key.keyValue,
          game: key.game,
          deviceLimit: key.deviceLimit,
          expiryDays: key.expiryDays,
        });
      }

      // Deduct credits
      await Reseller.findByIdAndUpdate(resellerId, { $inc: { credits: -keysToGenerate } });

      const updatedReseller = await Reseller.findById(resellerId);

      await AuditLog.create({
        userId: resellerId,
        userType: "reseller",
        action: "generate_keys",
        details: `Generated ${keysToGenerate} keys for ${game}`,
      });

      res.json({
        success: true,
        keys: generatedKeys,
        remainingCredits: updatedReseller?.credits || 0,
      });
    } catch (error) {
      console.error("Generate keys error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Get reseller's keys
  app.get("/api/reseller/keys", verifyResellerToken, async (req, res) => {
    try {
      const keys = await Key.find({ resellerId: (req as any).resellerId }).sort({ createdAt: -1 });
      res.json(keys);
    } catch (error) {
      console.error("Get keys error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Get reseller's recent keys (last 5)
  app.get("/api/reseller/keys/recent", verifyResellerToken, async (req, res) => {
    try {
      const keys = await Key.find({ resellerId: (req as any).resellerId })
        .sort({ createdAt: -1 })
        .limit(5);
      res.json(keys);
    } catch (error) {
      console.error("Get recent keys error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Delete key
  app.delete("/api/reseller/keys/:id", verifyResellerToken, async (req, res) => {
    try {
      const key = await Key.findOneAndDelete({ 
        _id: req.params.id, 
        resellerId: (req as any).resellerId 
      });
      
      if (!key) {
        return res.status(404).json({ success: false, error: "Key not found" });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Delete key error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Reset single key (remove all device bindings)
  app.post("/api/reseller/keys/:id/reset", verifyResellerToken, async (req, res) => {
    try {
      const resellerId = (req as any).resellerId;
      const keyId = req.params.id;

      const key = await Key.findOne({ _id: keyId, resellerId });
      
      if (!key) {
        return res.status(404).json({ success: false, error: "Key not found" });
      }

      // Reset the key - clear device bindings
      await Key.findByIdAndUpdate(keyId, { 
        deviceIds: [],
      });

      // Remove device registration logs for this key
      await DeviceRegistration.deleteMany({ keyId });

      await AuditLog.create({
        userId: resellerId,
        userType: "reseller",
        action: "reset_key",
        details: `Reset key ${key.keyValue} - cleared ${key.deviceIds.length} device(s)`,
      });

      res.json({ 
        success: true, 
        message: "Key has been reset successfully. Device bindings removed.",
        devicesRemoved: key.deviceIds.length
      });
    } catch (error) {
      console.error("Reset key error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Reset all keys (remove all device bindings from all reseller's keys)
  app.post("/api/reseller/keys/reset-all", verifyResellerToken, async (req, res) => {
    try {
      const resellerId = (req as any).resellerId;

      // Get all keys for this reseller that have device bindings
      const keysWithDevices = await Key.find({ 
        resellerId, 
        deviceIds: { $exists: true, $not: { $size: 0 } } 
      });

      const totalKeysReset = keysWithDevices.length;
      const totalDevicesRemoved = keysWithDevices.reduce((sum, key) => sum + key.deviceIds.length, 0);

      // Reset all keys - clear device bindings
      await Key.updateMany(
        { resellerId },
        { deviceIds: [] }
      );

      // Remove all device registration logs for this reseller's keys
      const keyIds = await Key.find({ resellerId }).select('_id');
      await DeviceRegistration.deleteMany({ keyId: { $in: keyIds.map(k => k._id) } });

      await AuditLog.create({
        userId: resellerId,
        userType: "reseller",
        action: "reset_all_keys",
        details: `Reset all keys - cleared devices from ${totalKeysReset} key(s), ${totalDevicesRemoved} device(s) total`,
      });

      res.json({ 
        success: true, 
        message: "All keys have been reset successfully.",
        keysReset: totalKeysReset,
        devicesRemoved: totalDevicesRemoved
      });
    } catch (error) {
      console.error("Reset all keys error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Pause single key
  app.post("/api/reseller/keys/:id/pause", verifyResellerToken, async (req, res) => {
    try {
      const resellerId = (req as any).resellerId;
      const keyId = req.params.id;

      const key = await Key.findOne({ _id: keyId, resellerId });
      
      if (!key) {
        return res.status(404).json({ success: false, error: "Key not found" });
      }

      if (key.isPaused) {
        return res.status(400).json({ success: false, error: "Key is already paused" });
      }

      await Key.findByIdAndUpdate(keyId, { 
        isPaused: true,
        pausedAt: new Date(),
      });

      await AuditLog.create({
        userId: resellerId,
        userType: "reseller",
        action: "pause_key",
        details: `Paused key ${key.keyValue}`,
      });

      res.json({ 
        success: true, 
        message: "Key has been paused successfully.",
      });
    } catch (error) {
      console.error("Pause key error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Unpause single key
  app.post("/api/reseller/keys/:id/unpause", verifyResellerToken, async (req, res) => {
    try {
      const resellerId = (req as any).resellerId;
      const keyId = req.params.id;

      const key = await Key.findOne({ _id: keyId, resellerId });
      
      if (!key) {
        return res.status(404).json({ success: false, error: "Key not found" });
      }

      if (!key.isPaused) {
        return res.status(400).json({ success: false, error: "Key is not paused" });
      }

      let daysAdded = 0;
      if (key.pausedAt && key.expiresAt) {
        const pauseDuration = Date.now() - new Date(key.pausedAt).getTime();
        const pauseDays = Math.ceil(pauseDuration / (1000 * 60 * 60 * 24));
        daysAdded = pauseDays;
        
        const newExpiryDate = new Date(key.expiresAt);
        newExpiryDate.setTime(newExpiryDate.getTime() + pauseDuration);
        
        await Key.findByIdAndUpdate(keyId, { 
          isPaused: false,
          pausedAt: null,
          expiresAt: newExpiryDate,
        });
      } else {
        await Key.findByIdAndUpdate(keyId, { 
          isPaused: false,
          pausedAt: null,
        });
      }

      await AuditLog.create({
        userId: resellerId,
        userType: "reseller",
        action: "unpause_key",
        details: `Unpaused key ${key.keyValue}${daysAdded > 0 ? ` - added ${daysAdded} day(s) back to expiry` : ''}`,
      });

      res.json({ 
        success: true, 
        message: `Key has been unpaused successfully.${daysAdded > 0 ? ` ${daysAdded} day(s) added back to expiry.` : ''}`,
        daysAdded,
      });
    } catch (error) {
      console.error("Unpause key error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Pause all keys
  app.post("/api/reseller/keys/pause-all", verifyResellerToken, async (req, res) => {
    try {
      const resellerId = (req as any).resellerId;

      const activeKeys = await Key.find({ 
        resellerId, 
        isPaused: { $ne: true }
      });

      const totalKeysPaused = activeKeys.length;

      if (totalKeysPaused === 0) {
        return res.status(400).json({ success: false, error: "No active keys to pause" });
      }

      await Key.updateMany(
        { resellerId, isPaused: { $ne: true } },
        { isPaused: true, pausedAt: new Date() }
      );

      await AuditLog.create({
        userId: resellerId,
        userType: "reseller",
        action: "pause_all_keys",
        details: `Paused ${totalKeysPaused} key(s)`,
      });

      res.json({ 
        success: true, 
        message: `${totalKeysPaused} key(s) have been paused successfully.`,
        keysPaused: totalKeysPaused,
      });
    } catch (error) {
      console.error("Pause all keys error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Unpause all keys
  app.post("/api/reseller/keys/unpause-all", verifyResellerToken, async (req, res) => {
    try {
      const resellerId = (req as any).resellerId;

      const pausedKeys = await Key.find({ 
        resellerId, 
        isPaused: true 
      });

      const totalKeysUnpaused = pausedKeys.length;

      if (totalKeysUnpaused === 0) {
        return res.status(400).json({ success: false, error: "No paused keys to unpause" });
      }

      for (const key of pausedKeys) {
        if (key.pausedAt && key.expiresAt) {
          const pauseDuration = Date.now() - new Date(key.pausedAt).getTime();
          const newExpiryDate = new Date(key.expiresAt);
          newExpiryDate.setTime(newExpiryDate.getTime() + pauseDuration);
          
          await Key.findByIdAndUpdate(key._id, { 
            isPaused: false,
            pausedAt: null,
            expiresAt: newExpiryDate,
          });
        } else {
          await Key.findByIdAndUpdate(key._id, { 
            isPaused: false,
            pausedAt: null,
          });
        }
      }

      await AuditLog.create({
        userId: resellerId,
        userType: "reseller",
        action: "unpause_all_keys",
        details: `Unpaused ${totalKeysUnpaused} key(s)`,
      });

      res.json({ 
        success: true, 
        message: `${totalKeysUnpaused} key(s) have been unpaused successfully.`,
        keysUnpaused: totalKeysUnpaused,
      });
    } catch (error) {
      console.error("Unpause all keys error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // ==================== USER CREDENTIALS ROUTES ====================

  // Generate user credentials (username/password pairs)
  app.post("/api/reseller/credentials/generate", verifyResellerToken, async (req, res) => {
    try {
      const resellerId = (req as any).resellerId;
      const { game, deviceLimit, expiryDays, numberOfCredentials = 1, customUsername, customPassword } = req.body;

      if (!game || !deviceLimit || !expiryDays) {
        return res.status(400).json({ success: false, error: "Missing required fields" });
      }

      const reseller = await Reseller.findById(resellerId);
      if (!reseller) {
        return res.status(404).json({ success: false, error: "Reseller not found" });
      }

      if (reseller.isBanned) {
        return res.status(403).json({ success: false, error: "Account suspended" });
      }

      const credentialsToGenerate = Math.min(numberOfCredentials, 100);
      
      if (reseller.credits < credentialsToGenerate) {
        return res.status(400).json({ 
          success: false, 
          error: `Insufficient credits. You need ${credentialsToGenerate} credits but have ${reseller.credits}` 
        });
      }

      const generatedCredentials = [];

      for (let i = 0; i < credentialsToGenerate; i++) {
        const username = (customUsername && credentialsToGenerate === 1) ? customUsername : generateUsername();
        const password = (customPassword && credentialsToGenerate === 1) ? customPassword : generatePassword();
        
        // Check if username already exists for this game
        const existingCredential = await UserCredential.findOne({ username, game });
        if (existingCredential) {
          return res.status(400).json({ success: false, error: `Username "${username}" already exists for ${game}` });
        }

        const credential = await UserCredential.create({
          resellerId,
          username,
          password,
          game,
          deviceLimit,
          expiryDays,
        });

        generatedCredentials.push({
          username: credential.username,
          password: credential.password,
          game: credential.game,
          deviceLimit: credential.deviceLimit,
          expiryDays: credential.expiryDays,
        });
      }

      // Deduct credits
      await Reseller.findByIdAndUpdate(resellerId, { $inc: { credits: -credentialsToGenerate } });

      const updatedReseller = await Reseller.findById(resellerId);

      await AuditLog.create({
        userId: resellerId,
        userType: "reseller",
        action: "generate_credentials",
        details: `Generated ${credentialsToGenerate} credential(s) for ${game}`,
      });

      res.json({
        success: true,
        credentials: generatedCredentials,
        remainingCredits: updatedReseller?.credits || 0,
      });
    } catch (error) {
      console.error("Generate credentials error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Get reseller's credentials
  app.get("/api/reseller/credentials", verifyResellerToken, async (req, res) => {
    try {
      const credentials = await UserCredential.find({ resellerId: (req as any).resellerId }).sort({ createdAt: -1 });
      res.json(credentials);
    } catch (error) {
      console.error("Get credentials error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Get reseller's recent credentials (last 5)
  app.get("/api/reseller/credentials/recent", verifyResellerToken, async (req, res) => {
    try {
      const credentials = await UserCredential.find({ resellerId: (req as any).resellerId })
        .sort({ createdAt: -1 })
        .limit(5);
      res.json(credentials);
    } catch (error) {
      console.error("Get recent credentials error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Delete credential
  app.delete("/api/reseller/credentials/:id", verifyResellerToken, async (req, res) => {
    try {
      const credential = await UserCredential.findOneAndDelete({ 
        _id: req.params.id, 
        resellerId: (req as any).resellerId 
      });
      
      if (!credential) {
        return res.status(404).json({ success: false, error: "Credential not found" });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Delete credential error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Reset single credential (remove all device bindings)
  app.post("/api/reseller/credentials/:id/reset", verifyResellerToken, async (req, res) => {
    try {
      const resellerId = (req as any).resellerId;
      const credentialId = req.params.id;

      const credential = await UserCredential.findOne({ _id: credentialId, resellerId });
      
      if (!credential) {
        return res.status(404).json({ success: false, error: "Credential not found" });
      }

      // Reset the credential - clear device bindings
      await UserCredential.findByIdAndUpdate(credentialId, { 
        deviceIds: [],
      });

      // Remove device registration logs for this credential
      await DeviceRegistration.deleteMany({ credentialId });

      await AuditLog.create({
        userId: resellerId,
        userType: "reseller",
        action: "reset_credential",
        details: `Reset credential ${credential.username} - cleared ${credential.deviceIds.length} device(s)`,
      });

      res.json({ 
        success: true, 
        message: "Credential has been reset successfully. Device bindings removed.",
        devicesRemoved: credential.deviceIds.length
      });
    } catch (error) {
      console.error("Reset credential error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Reset all credentials (remove all device bindings)
  app.post("/api/reseller/credentials/reset-all", verifyResellerToken, async (req, res) => {
    try {
      const resellerId = (req as any).resellerId;

      const credentialsWithDevices = await UserCredential.find({ 
        resellerId, 
        deviceIds: { $exists: true, $not: { $size: 0 } } 
      });

      const totalCredentialsReset = credentialsWithDevices.length;
      const totalDevicesRemoved = credentialsWithDevices.reduce((sum, cred) => sum + cred.deviceIds.length, 0);

      await UserCredential.updateMany(
        { resellerId },
        { deviceIds: [] }
      );

      const credentialIds = await UserCredential.find({ resellerId }).select('_id');
      await DeviceRegistration.deleteMany({ credentialId: { $in: credentialIds.map(c => c._id) } });

      await AuditLog.create({
        userId: resellerId,
        userType: "reseller",
        action: "reset_all_credentials",
        details: `Reset all credentials - cleared devices from ${totalCredentialsReset} credential(s), ${totalDevicesRemoved} device(s) total`,
      });

      res.json({ 
        success: true, 
        message: "All credentials have been reset successfully.",
        credentialsReset: totalCredentialsReset,
        devicesRemoved: totalDevicesRemoved
      });
    } catch (error) {
      console.error("Reset all credentials error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Pause single credential
  app.post("/api/reseller/credentials/:id/pause", verifyResellerToken, async (req, res) => {
    try {
      const resellerId = (req as any).resellerId;
      const credentialId = req.params.id;

      const credential = await UserCredential.findOne({ _id: credentialId, resellerId });
      
      if (!credential) {
        return res.status(404).json({ success: false, error: "Credential not found" });
      }

      if (credential.isPaused) {
        return res.status(400).json({ success: false, error: "Credential is already paused" });
      }

      await UserCredential.findByIdAndUpdate(credentialId, { 
        isPaused: true,
        pausedAt: new Date(),
      });

      await AuditLog.create({
        userId: resellerId,
        userType: "reseller",
        action: "pause_credential",
        details: `Paused credential ${credential.username}`,
      });

      res.json({ 
        success: true, 
        message: "Credential has been paused successfully.",
      });
    } catch (error) {
      console.error("Pause credential error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Unpause single credential
  app.post("/api/reseller/credentials/:id/unpause", verifyResellerToken, async (req, res) => {
    try {
      const resellerId = (req as any).resellerId;
      const credentialId = req.params.id;

      const credential = await UserCredential.findOne({ _id: credentialId, resellerId });
      
      if (!credential) {
        return res.status(404).json({ success: false, error: "Credential not found" });
      }

      if (!credential.isPaused) {
        return res.status(400).json({ success: false, error: "Credential is not paused" });
      }

      let daysAdded = 0;
      if (credential.pausedAt && credential.expiresAt) {
        const pauseDuration = Date.now() - new Date(credential.pausedAt).getTime();
        const pauseDays = Math.ceil(pauseDuration / (1000 * 60 * 60 * 24));
        daysAdded = pauseDays;
        
        const newExpiryDate = new Date(credential.expiresAt);
        newExpiryDate.setTime(newExpiryDate.getTime() + pauseDuration);
        
        await UserCredential.findByIdAndUpdate(credentialId, { 
          isPaused: false,
          pausedAt: null,
          expiresAt: newExpiryDate,
        });
      } else {
        await UserCredential.findByIdAndUpdate(credentialId, { 
          isPaused: false,
          pausedAt: null,
        });
      }

      await AuditLog.create({
        userId: resellerId,
        userType: "reseller",
        action: "unpause_credential",
        details: `Unpaused credential ${credential.username}${daysAdded > 0 ? ` - added ${daysAdded} day(s) back to expiry` : ''}`,
      });

      res.json({ 
        success: true, 
        message: `Credential has been unpaused successfully.${daysAdded > 0 ? ` ${daysAdded} day(s) added back to expiry.` : ''}`,
        daysAdded,
      });
    } catch (error) {
      console.error("Unpause credential error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Pause all credentials
  app.post("/api/reseller/credentials/pause-all", verifyResellerToken, async (req, res) => {
    try {
      const resellerId = (req as any).resellerId;

      const activeCredentials = await UserCredential.find({ 
        resellerId, 
        isPaused: false 
      });

      const totalCredentialsPaused = activeCredentials.length;

      await UserCredential.updateMany(
        { resellerId, isPaused: false },
        { isPaused: true, pausedAt: new Date() }
      );

      await AuditLog.create({
        userId: resellerId,
        userType: "reseller",
        action: "pause_all_credentials",
        details: `Paused ${totalCredentialsPaused} credential(s)`,
      });

      res.json({ 
        success: true, 
        message: `${totalCredentialsPaused} credential(s) have been paused successfully.`,
        credentialsPaused: totalCredentialsPaused,
      });
    } catch (error) {
      console.error("Pause all credentials error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Unpause all credentials
  app.post("/api/reseller/credentials/unpause-all", verifyResellerToken, async (req, res) => {
    try {
      const resellerId = (req as any).resellerId;

      const pausedCredentials = await UserCredential.find({ 
        resellerId, 
        isPaused: true 
      });

      const totalCredentialsUnpaused = pausedCredentials.length;

      for (const credential of pausedCredentials) {
        if (credential.pausedAt && credential.expiresAt) {
          const pauseDuration = Date.now() - new Date(credential.pausedAt).getTime();
          
          const newExpiryDate = new Date(credential.expiresAt);
          newExpiryDate.setTime(newExpiryDate.getTime() + pauseDuration);
          
          await UserCredential.findByIdAndUpdate(credential._id, { 
            isPaused: false,
            pausedAt: null,
            expiresAt: newExpiryDate,
          });
        } else {
          await UserCredential.findByIdAndUpdate(credential._id, { 
            isPaused: false,
            pausedAt: null,
          });
        }
      }

      await AuditLog.create({
        userId: resellerId,
        userType: "reseller",
        action: "unpause_all_credentials",
        details: `Unpaused ${totalCredentialsUnpaused} credential(s)`,
      });

      res.json({ 
        success: true, 
        message: `${totalCredentialsUnpaused} credential(s) have been unpaused successfully.`,
        credentialsUnpaused: totalCredentialsUnpaused,
      });
    } catch (error) {
      console.error("Unpause all credentials error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // ==================== PUBLIC API ROUTES ====================

  // Validate key (for apps)
  app.post("/api/key/validate", async (req, res) => {
    try {
      const { key: keyValue, deviceId, game } = req.body;

      if (!keyValue || !deviceId || !game) {
        return res.status(400).json({ success: false, error: "Key, device ID, and game are required" });
      }

      const key = await Key.findOne({ keyValue, game });
      
      if (!key) {
        return res.status(404).json({ success: false, error: "Invalid key" });
      }

      if (!key.isActive) {
        return res.status(400).json({ success: false, error: "Key is inactive" });
      }

      // Check if key is paused
      if (key.isPaused) {
        return res.status(400).json({ success: false, error: "Key is paused" });
      }

      // Check if expired
      if (key.expiresAt && new Date(key.expiresAt) < new Date()) {
        return res.status(400).json({ success: false, error: "Key has expired" });
      }

      // Check device limit
      if (!key.deviceIds.includes(deviceId)) {
        if (key.deviceIds.length >= key.deviceLimit) {
          return res.status(400).json({ 
            success: false, 
            error: "Device limit exceeded. This key can only be used on " + key.deviceLimit + " device(s)" 
          });
        }

        // Add device and activate key if first use
        const updates: any = { $addToSet: { deviceIds: deviceId } };
        
        if (!key.activatedAt) {
          const expiresAt = new Date();
          expiresAt.setDate(expiresAt.getDate() + key.expiryDays);
          updates.activatedAt = new Date();
          updates.expiresAt = expiresAt;
        }

        await Key.findByIdAndUpdate(key._id, updates);

        // Log device registration
        await DeviceRegistration.create({ keyId: key._id, deviceId });
      }

      const updatedKey = await Key.findById(key._id);
      
      const remainingDays = updatedKey?.expiresAt 
        ? Math.ceil((new Date(updatedKey.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
        : key.expiryDays;

      res.json({
        success: true,
        data: {
          valid: true,
          expiresAt: updatedKey?.expiresAt,
          remainingDays: Math.max(0, remainingDays),
          game: key.game,
          deviceLimit: key.deviceLimit,
          devicesUsed: updatedKey?.deviceIds.length || 1,
        },
      });
    } catch (error) {
      console.error("Validate key error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Quick key check
  app.get("/api/key/check/:key", async (req, res) => {
    try {
      const key = await Key.findOne({ keyValue: req.params.key });
      
      if (!key) {
        return res.json({ success: true, data: { exists: false } });
      }

      const isExpired = key.expiresAt ? new Date(key.expiresAt) < new Date() : false;

      res.json({
        success: true,
        data: {
          exists: true,
          isActive: key.isActive,
          isExpired,
          game: key.game,
        },
      });
    } catch (error) {
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Validate credential (username/password) for apps
  app.post("/api/credential/validate", async (req, res) => {
    try {
      const { username, password, deviceId, game } = req.body;

      if (!username || !password || !deviceId || !game) {
        return res.status(400).json({ success: false, error: "Username, password, device ID, and game are required" });
      }

      const credential = await UserCredential.findOne({ username, password, game });
      
      if (!credential) {
        return res.status(404).json({ success: false, error: "Invalid username or password" });
      }

      if (!credential.isActive) {
        return res.status(400).json({ success: false, error: "Credential is inactive" });
      }

      if (credential.isPaused) {
        return res.status(400).json({ success: false, error: "Credential is paused" });
      }

      if (credential.expiresAt && new Date(credential.expiresAt) < new Date()) {
        return res.status(400).json({ success: false, error: "Credential has expired" });
      }

      if (!credential.deviceIds.includes(deviceId)) {
        if (credential.deviceIds.length >= credential.deviceLimit) {
          return res.status(400).json({ 
            success: false, 
            error: "Device limit exceeded. This credential can only be used on " + credential.deviceLimit + " device(s)" 
          });
        }

        const updates: any = { $addToSet: { deviceIds: deviceId } };
        
        if (!credential.activatedAt) {
          const expiresAt = new Date();
          expiresAt.setDate(expiresAt.getDate() + credential.expiryDays);
          updates.activatedAt = new Date();
          updates.expiresAt = expiresAt;
        }

        await UserCredential.findByIdAndUpdate(credential._id, updates);

        await DeviceRegistration.create({ credentialId: credential._id, deviceId });
      }

      const updatedCredential = await UserCredential.findById(credential._id);
      
      const remainingDays = updatedCredential?.expiresAt 
        ? Math.ceil((new Date(updatedCredential.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
        : credential.expiryDays;

      res.json({
        success: true,
        data: {
          valid: true,
          expiresAt: updatedCredential?.expiresAt,
          remainingDays: Math.max(0, remainingDays),
          game: credential.game,
          deviceLimit: credential.deviceLimit,
          devicesUsed: updatedCredential?.deviceIds.length || 1,
        },
      });
    } catch (error) {
      console.error("Validate credential error:", error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Quick credential check
  app.post("/api/credential/check", async (req, res) => {
    try {
      const { username, game } = req.body;
      const credential = await UserCredential.findOne({ username, game });
      
      if (!credential) {
        return res.json({ success: true, data: { exists: false } });
      }

      const isExpired = credential.expiresAt ? new Date(credential.expiresAt) < new Date() : false;

      res.json({
        success: true,
        data: {
          exists: true,
          isActive: credential.isActive,
          isExpired,
          game: credential.game,
        },
      });
    } catch (error) {
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  // Check for updates
  app.get("/api/update/check/:game", async (req, res) => {
    try {
      // Only return active updates
      const update = await AppUpdate.findOne({ game: req.params.game, isActive: true }).sort({ createdAt: -1 });
      
      if (!update) {
        return res.json({ success: true, data: { hasUpdate: false } });
      }

      res.json({
        success: true,
        data: {
          hasUpdate: true,
          version: update.version,
          updateUrl: update.updateUrl,
          buttonName: update.buttonName || "Update",
          changelog: update.changelog,
        },
      });
    } catch (error) {
      res.status(500).json({ success: false, error: "Server error" });
    }
  });

  return httpServer;
}
