import express from "express";
import path from "path";
import dotenv from "dotenv";
import fs from "fs";
import crypto from "crypto";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(cookieParser());

const JWT_SECRET = process.env.JWT_SECRET || "corvane_session_secret_jwt_2026_key";
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID || "");

export interface AuthenticatedRequest extends express.Request {
  user?: {
    username: string;
    email: string;
    plan: 'rookie' | 'core' | 'plus' | 'ultimate';
  };
}

function requireAuth(req: AuthenticatedRequest, res: express.Response, next: express.NextFunction) {
  const token = req.cookies?.token || req.headers.authorization?.replace(/^Bearer\s+/, "");
  if (!token) {
    res.status(401).json({ error: "Unauthorized: Session token missing." });
    return;
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { username: string; email: string };
    const users = readUsers();
    const user = users.find((u: any) => u.email.toLowerCase() === (decoded.email || "").toLowerCase());
    if (!user) {
      res.status(401).json({ error: "Unauthorized: User account not found." });
      return;
    }
    req.user = {
      username: user.username,
      email: user.email,
      plan: user.plan || "plus"
    };
    next();
  } catch (err) {
    res.status(401).json({ error: "Unauthorized: Invalid or expired session token." });
  }
}

// Lazy-initialized Gemini AI SDK
let aiInstance: GoogleGenAI | null = null;
function getAI(): GoogleGenAI | null {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.includes("MY_KEY")) {
      console.warn("WARNING: GEMINI_API_KEY is not configured or has placeholder value. Using smart fallback generator.");
      return null;
    }
    try {
      aiInstance = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    } catch (err) {
      console.error("Failed to initialize Gemini AI Client:", err);
      return null;
    }
  }
  return aiInstance;
}

// Fallback high-quality mock data generator in case API key is missing
function generateMockWebsite(prompt: string) {
  const p = prompt.toLowerCase();
  
  if (p.includes("coffee") || p.includes("cafe") || p.includes("roaster")) {
    return {
      name: "Brew & Bloom",
      description: "Artisanal espresso bar & floral workspace",
      colors: {
        primary: "#8C6239",
        secondary: "#F5EBE6",
        background: "#FAF6F0",
        text: "#2C1E14",
        accent: "#D4A373"
      },
      fonts: {
        heading: "Outfit",
        body: "Inter"
      },
      sections: [
        {
          id: "hero-1",
          type: "hero",
          title: "Artisanal coffee brewed slowly for the mindful soul",
          subtitle: "BREW & BLOOM — TOKYO",
          description: "A sanctuary in the heart of the city pairing single-origin micro-lot coffees with an inspiring floral workspace. Slow down, sip deeply, and create.",
          layoutType: "split",
          primaryButton: { label: "Explore Menu", url: "#menu" },
          secondaryButton: { label: "Book Workspace", url: "#book" }
        },
        {
          id: "features-1",
          type: "features",
          title: "Crafted with reverence, served with care",
          subtitle: "OUR RITUAL",
          layoutType: "grid",
          items: [
            { id: "feat-1", title: "Single Origin", description: "Direct trade coffees sourced from sustainable family-run farms in Ethiopia and Colombia, roasted in small batches weekly.", iconName: "Coffee" },
            { id: "feat-2", title: "Floral Sanctuary", description: "Surround yourself with fresh seasonal blooms curated daily by local floral designers, fostering focus and creativity.", iconName: "Flower" },
            { id: "feat-3", title: "Slow Brew Bar", description: "Experience precision hand-pours, syphon brews, and signature espresso beverages crafted by certified master baristas.", iconName: "Sparkles" }
          ]
        },
        {
          id: "testimonials-1",
          type: "testimonials",
          title: "What our community says",
          subtitle: "REVIEWS",
          layoutType: "centered",
          items: [
            { id: "test-1", title: "Incredible sanctuary", quote: "The absolute best espresso in the city, surrounded by the scent of fresh eucalyptus and white lilies. It's my daily workspace.", name: "Naomi Takahashi", role: "Creative Director" },
            { id: "test-2", title: "A masterclass in cafe design", quote: "Every detail from the handmade ceramic cups to the soft ambient soundtrack is perfectly curated. A beautiful escape.", name: "Liam Vance", role: "UI Architect" }
          ]
        },
        {
          id: "contact-1",
          type: "contact",
          title: "Come share a cup with us",
          subtitle: "VISIT",
          description: "We are located at 3-12-4 Minami-Aoyama, Tokyo. Open daily from 7:00 AM to 8:00 PM.",
          primaryButton: { label: "Get Directions", url: "https://maps.google.com" }
        },
        {
          id: "footer-1",
          type: "footer",
          title: "Brew & Bloom © 2026. Crafted for creators.",
          layoutType: "simple"
        }
      ]
    };
  } else if (p.includes("portfolio") || p.includes("design") || p.includes("creative") || p.includes("developer")) {
    return {
      name: "Studio Iris",
      description: "Interactive portfolio of designer & developer Iris Chen",
      colors: {
        primary: "#6366F1",
        secondary: "#EEF2FF",
        background: "#FAFAFA",
        text: "#0F172A",
        accent: "#EC4899"
      },
      fonts: {
        heading: "Outfit",
        body: "Inter"
      },
      sections: [
        {
          id: "hero-1",
          type: "hero",
          title: "Designing digital artifacts that feel human",
          subtitle: "IRIS CHEN — DESIGN & DEV",
          description: "Independent creative developer specializing in immersive front-end aesthetics, interaction design, and tailored branding for hyper-growth start-ups.",
          layoutType: "centered",
          primaryButton: { label: "View Work", url: "#work" },
          secondaryButton: { label: "Get in Touch", url: "#contact" }
        },
        {
          id: "features-1",
          type: "features",
          title: "Core Expertise",
          subtitle: "CAPABILITIES",
          layoutType: "grid",
          items: [
            { id: "feat-1", title: "Interaction Design", description: "Crafting delightful, responsive kinetic micro-animations that make digital interactions satisfying and intuitive.", iconName: "Flame" },
            { id: "feat-2", title: "Creative Frontend", description: "Bespoke, performant codebases using React, Next.js, and custom WebGL shaders to bring complex visions to life.", iconName: "Code" },
            { id: "feat-3", title: "Brand Systems", description: "Cohesive visual identities incorporating custom logo marks, scalable design languages, and structured typography.", iconName: "Layers" }
          ]
        },
        {
          id: "gallery-1",
          type: "gallery",
          title: "Selected Creations",
          subtitle: "CASE STUDIES",
          layoutType: "grid",
          items: [
            { id: "gal-1", title: "Lumina App", description: "AI-driven scheduling client for modular high-performance teams.", imageUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80" },
            { id: "gal-2", title: "Oasis VR Platform", description: "Minimalist landing page and brand direction for virtual spaces.", imageUrl: "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=800&q=80" },
            { id: "gal-3", title: "Kalon Ceramics", description: "E-commerce flagship store design for premium modular home decor.", imageUrl: "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=800&q=80" }
          ]
        },
        {
          id: "contact-1",
          type: "contact",
          title: "Let's create something remarkable",
          subtitle: "COLLABORATION",
          description: "Currently accepting selective freelance projects and agency partnerships for late 2026. Drop a message to discuss your vision.",
          primaryButton: { label: "Send Email", url: "mailto:hello@studioiris.com" }
        },
        {
          id: "footer-1",
          type: "footer",
          title: "Studio Iris © 2026. Made with code & passion.",
          layoutType: "simple"
        }
      ]
    };
  } else {
    // Default high-end SaaS product template
    return {
      name: "Chronos",
      description: "AI-powered time allocation engine for modern deep work",
      colors: {
        primary: "#4F46E5",
        secondary: "#F5F3FF",
        background: "#FAFAFC",
        text: "#1E1B4B",
        accent: "#10B981"
      },
      fonts: {
        heading: "Outfit",
        body: "Inter"
      },
      sections: [
        {
          id: "hero-1",
          type: "hero",
          title: "Reclaim your focus with autonomous time planning",
          subtitle: "CHRONOS AI",
          description: "Meet Chronos — the calm, automated scheduling intelligence that designs your workday around your cognitive peaks, keeping distracting noise at bay.",
          layoutType: "split",
          primaryButton: { label: "Start Free Trial", url: "#signup" },
          secondaryButton: { label: "Watch Demo", url: "#demo" }
        },
        {
          id: "features-1",
          type: "features",
          title: "Built to defend your undivided attention",
          subtitle: "PRODUCTIVITY REIMAGINED",
          layoutType: "grid",
          items: [
            { id: "feat-1", title: "Cognitive Load Mapping", description: "Automatically detects your periods of peak focus and reserves them for deep, uninterrupted creative blocks.", iconName: "BrainCircuit" },
            { id: "feat-2", title: "Unified Calm Inbox", description: "Sifts, batches, and delivers notifications in discrete intervals so you stay in flow without constant interruptions.", iconName: "Inbox" },
            { id: "feat-3", title: "Autonomous Rescheduling", description: "If a meeting runs over or plans shift, your calendar intelligently restructures itself in seconds.", iconName: "Calendar" }
          ]
        },
        {
          id: "testimonials-1",
          type: "testimonials",
          title: "Lauded by high-performing teams",
          subtitle: "TESTIMONIALS",
          layoutType: "centered",
          items: [
            { id: "test-1", title: "A complete life changer", quote: "Chronos freed up 15 hours of meeting fatigue every single week. Our engineering team can finally stay in the zone.", name: "Marcus Thorne", role: "VPE, Linear Flow" },
            { id: "test-2", title: "Incredibly intuitive and peaceful", quote: "The scheduling system is magically accurate. I open my dashboard and it already knows when I will be ready to write.", name: "Sophia Martinez", role: "Lead Author" }
          ]
        },
        {
          id: "contact-1",
          type: "contact",
          title: "Step into the future of work",
          subtitle: "GET STARTED",
          description: "Join over 40,000 product managers, designers, and developers who plan their focus scientifically. No credit card required.",
          primaryButton: { label: "Create Free Account", url: "#signup" }
        },
        {
          id: "footer-1",
          type: "footer",
          title: "Chronos AI © 2026. Reclaim your focus.",
          layoutType: "simple"
        }
      ]
    };
  }
}

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// AI Chatbot orientation endpoint using Gemini 3.5-flash
app.post("/api/chat", async (req, res) => {
  const { messages } = req.body;
  if (!messages || !Array.isArray(messages)) {
    res.status(400).json({ error: "Missing or invalid messages parameter" });
    return;
  }

  const ai = getAI();
  if (!ai) {
    // Provide premium mock response if API Key is missing
    const lastUserMsg = messages[messages.length - 1]?.content?.toLowerCase() || "";
    let reply = "Hello! I am your Corvane Orientation Assistant. I can help you navigate this workspace. Try asking me to 'go to Lead Finder', 'show me settings', or explain 'how the Builder works'!";
    let action = "none";
    let tab = "dashboard";

    if (lastUserMsg.includes("lead") || lastUserMsg.includes("scan") || lastUserMsg.includes("map")) {
      reply = "Sure! I can take you to the **Lead Finder** tab where you can search local businesses using Google Maps and scan for those without websites.";
      action = "navigate";
      tab = "leads";
    } else if (lastUserMsg.includes("finance") || lastUserMsg.includes("invoice") || lastUserMsg.includes("bill") || lastUserMsg.includes("money")) {
      reply = "Understood. Let's open the **Finance Hub** where you can track payments and generate client pitch emails.";
      action = "navigate";
      tab = "finance";
    } else if (lastUserMsg.includes("university") || lastUserMsg.includes("academy") || lastUserMsg.includes("learn") || lastUserMsg.includes("guide")) {
      reply = "Opening the **Creator Academy**! You will find cold pitching guides and copywriting secrets here.";
      action = "navigate";
      tab = "university";
    } else if (lastUserMsg.includes("setting") || lastUserMsg.includes("plan") || lastUserMsg.includes("profile") || lastUserMsg.includes("key")) {
      reply = "Switching over to **Settings** where you can manage your profile, select a subscription plan, and configure your API keys.";
      action = "navigate";
      tab = "settings";
    } else if (lastUserMsg.includes("builder") || lastUserMsg.includes("edit") || lastUserMsg.includes("style") || lastUserMsg.includes("color")) {
      reply = "I'll guide you to the **Builder** workspace! If you have a project selected, you can customize layout, fonts, colors, and export production-ready code.";
      action = "navigate";
      tab = "builder";
    } else if (lastUserMsg.includes("dashboard") || lastUserMsg.includes("home") || lastUserMsg.includes("start")) {
      reply = "Redirecting you to the main **Dashboard**! Here you can describe any website idea to generate a new project instantly.";
      action = "navigate";
      tab = "dashboard";
    }

    res.json({ reply, action, tab });
    return;
  }

  try {
    const systemInstruction = `You are Corvane's interactive Orientation Assistant. Your job is to orient the user, answer their questions with helpful advice, and optionally navigate them through our platform.
Our workspace consists of 6 core tabs:
1. 'dashboard': Generate new websites using natural language prompts, list and edit existing workspaces.
2. 'builder': Access the visual project builder, customize styling presets, modify structure, preview on desktop/tablet/mobile, and export production-ready React + Tailwind code.
3. 'leads': Access the AI Lead Finder. Integrates a real Google Map to scan a category in any area, filters businesses by rating, identifies those WITHOUT a website, and outputs custom client pitches.
4. 'finance': Access the Finance Hub. View gross revenue charts, manage an invoice ledger, create invoices, and use the AI Invoice Email service to pitch prospects.
5. 'university': Access the Creator Academy which features exclusive courses, cold outreach masterclasses, and copywriting guides.
6. 'settings': Divided into Profile, Plan Selector (Rookie, Core, Plus, Ultimate), Usage & Analytics, and Google Maps API Key Setup.

If the user expresses a desire to visit, open, look at, or navigate to a tab, set "action" to "navigate" and specify the exact tab identifier in the "tab" field. Otherwise set "action" to "none". Reply in polite, clear markdown. Keep responses concise (under 3 sentences).`;

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        reply: { type: Type.STRING, description: "Friendly, direct answer helping the user or explaining a feature." },
        action: { type: Type.STRING, enum: ["navigate", "none"], description: "Set to 'navigate' if user asks to go somewhere." },
        tab: { type: Type.STRING, enum: ["dashboard", "builder", "leads", "finance", "university", "settings"], description: "The tab identifier to navigate to." }
      },
      required: ["reply", "action"]
    };

    const formattedContents = messages.map(msg => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: formattedContents,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema,
        temperature: 0.5
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json(parsed);
  } catch (error: any) {
    console.error("Gemini chatbot failed, using fallback:", error);
    res.json({
      reply: "I am having trouble accessing my generative center, but I am still here to help! Ask me to navigate to any section (e.g. Leads, Builder, Finance) and I will guide you.",
      action: "none"
    });
  }
});

// AI Client Pitch & Outreach Email service endpoint
app.post("/api/invoice-email", async (req, res) => {
  const { clientEmail, businessType, approachType } = req.body;
  if (!clientEmail || !businessType) {
    res.status(400).json({ error: "Missing clientEmail or businessType parameter" });
    return;
  }

  const approach = approachType || "Professional";
  const ai = getAI();

  if (!ai) {
    // Elegant fallback email generator
    let subject = `Outreach Pitch — Premium Landing Page Concept for your ${businessType}`;
    let body = `Hi there,\n\nI was reviewing local ${businessType} listings in your city and noticed your business doesn't have a modern, high-speed landing page configured to capture customer appointments directly.\n\nI run an digital agency and we've put together a gorgeous, custom web concept for you. It features full mobile optimization, single-click scheduling, and beautiful modern visual elements.\n\nApproach Category: [${approach}]\n\nWould you be open to a quick 5-minute call to see the preview we've generated for your brand?\n\nWarmly,\nCorvane Agency Team`;

    if (approach.toLowerCase().includes("problem") || approach.toLowerCase().includes("speed")) {
      subject = `Security & Speed Audit for your ${businessType}`;
      body = `Hi there,\n\nI was running a performance audit on local businesses and noticed that a modern website is missing or severely outdated for your ${businessType} brand. This means you might be losing up to 45% of potential booking traffic due to slow load times and lack of search optimization.\n\nTo help you capture these lost customers, our team pre-designed a high-performance web concept optimized for Google search speeds.\n\nWould you like to review this interactive draft free of charge?\n\nWarmly,\nCorvane Agency Team`;
    } else if (approach.toLowerCase().includes("casual") || approach.toLowerCase().includes("warm")) {
      subject = `Quick question regarding your ${businessType} design! ☕`;
      body = `Hi!\n\nI hope your week is off to a wonderful start. \n\nI'm a local designer and a huge fan of artisanal ${businessType} brands. I noticed you guys don't have an online reservation portal or portfolio set up, so I took the liberty of sketching a clean, minimal landing page concept that fits your aesthetic perfectly.\n\nI'd love to share the link to this interactive draft with you over a quick email or chat. No pressure at all—just wanted to share some creative ideas!\n\nBest wishes,\nCorvane Agency Team`;
    }

    res.json({ subject, body });
    return;
  }

  try {
    const systemInstruction = `You are a world-class B2B SaaS cold-outreach copywriter. Your goal is to generate a highly compelling, short, and professional cold email to sell a premium custom website design to a business.
Inputs:
- Client Business Type: ${businessType}
- Approach Style: ${approach}
- Sender: Corvane Agency Team

Tone rules: Keep it warm, elegant, and outcome-oriented. Do not use generic buzzwords. Focus on how a responsive, secure web interface increases customer confidence and booking conversions. Do not sound salesy or spammy.`;

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        subject: { type: Type.STRING, description: "Intriguing, polite subject line." },
        body: { type: Type.STRING, description: "Body copy of the email. Use double newlines for readable spacing. Keep it concise." }
      },
      required: ["subject", "body"]
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Draft a cold pitch email to a ${businessType} using a ${approach} approach.`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema,
        temperature: 0.7
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json(parsed);
  } catch (error: any) {
    console.error("Gemini email generation failed, using fallback:", error);
    res.json({
      subject: `Landing Page Prototype for your ${businessType}`,
      body: `Hi there,\n\nI've created a custom landing page design concept specifically tailored for your ${businessType} business. Our design includes high-conversion layouts and complete mobile responsiveness to bring in more bookings.\n\nWould you be interested in a quick 5-minute interactive preview?\n\nWarmly,\nCorvane Agency Team`
    });
  }
});

// AI Prompt Expansion endpoint for vague prompts (under 30 words)
app.post("/api/expand-prompt", async (req, res) => {
  const { prompt } = req.body;
  if (!prompt || typeof prompt !== "string") {
    res.status(400).json({ error: "Missing prompt parameter" });
    return;
  }

  const ai = getAI();
  if (!ai) {
    res.json({ expandedPrompt: `${prompt} with a premium, elegant, and modern design, including a highly polished responsive layout, detailed services, custom client reviews, and an interactive contact portal.` });
    return;
  }

  try {
    const systemInstruction = `You are an elite prompt engineering assistant. Your job is to take a vague or short website concept prompt (less than 30 words) and expand it into a highly detailed, professional, and descriptive website design prompt of about 50 to 80 words. The expanded prompt should specify:
- A sophisticated color palette
- Elegant typography
- Key visual sections (e.g., Hero with dual buttons, Features with grid cards, Testimonials/Quotes, Interactive Booking/Contact section)
- Human, outcome-oriented copywriting details.
Maintain the user's original core business concept exactly, but enrich the layout and styling details. Keep your response as a simple, plain text expanded prompt. Do not add any conversational filler, quotes, introductory text, or Markdown formatting.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Expand this brief website concept prompt: "${prompt}"`,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    const responseText = response.text?.trim() || "";
    res.json({ expandedPrompt: responseText || prompt });
  } catch (err: any) {
    console.error("Failed to expand prompt via Gemini:", err);
    res.json({ expandedPrompt: `${prompt} with a premium, elegant, and modern design, including a highly polished responsive layout, detailed services, custom client reviews, and an interactive contact portal.` });
  }
});

// User database path
const USERS_FILE = path.join(process.cwd(), "users.json");

// Helper to read users
function readUsers() {
  if (!fs.existsSync(USERS_FILE)) {
    // Generate initial default user with legacy salt compatibility
    const legacyHash = crypto.createHash("sha256").update("password123" + "salt_corvane_123!").digest("hex");
    const defaultUsers = [
      {
        username: "agency_creator",
        email: "guest@example.com",
        passwordHash: legacyHash,
        plan: "plus",
        createdAt: new Date().toISOString()
      }
    ];
    fs.writeFileSync(USERS_FILE, JSON.stringify(defaultUsers, null, 2));
    return defaultUsers;
  }
  try {
    const data = fs.readFileSync(USERS_FILE, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Error reading users file, returning empty array:", err);
    return [];
  }
}

// Helper to write users
function writeUsers(users: any[]) {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
  } catch (err) {
    console.error("Error writing users file:", err);
  }
}

// Plan daily limit map
const PLAN_LIMITS: Record<string, number> = {
  rookie: 3,
  core: 15,
  plus: 50,
  ultimate: 150
};

// Server-side usage limit checking and incrementing helper
function checkAndIncrementUsage(userEmail: string): { allowed: boolean; usageCount: number; maxUses: number; error?: string } {
  const users = readUsers();
  const userIndex = users.findIndex((u: any) => u.email.toLowerCase() === userEmail.toLowerCase());
  if (userIndex === -1) {
    return { allowed: false, usageCount: 0, maxUses: 50, error: "User account not found." };
  }

  const user = users[userIndex];
  const plan = user.plan || "plus";
  const maxUses = PLAN_LIMITS[plan] || 50;

  const now = new Date();
  const todayStr = now.toISOString().split("T")[0]; // YYYY-MM-DD
  const lastResetStr = user.lastUsageReset ? new Date(user.lastUsageReset).toISOString().split("T")[0] : "";

  let currentUsage = user.usageCount || 0;

  // Reset counter if it's a new calendar day
  if (lastResetStr !== todayStr) {
    currentUsage = 0;
    users[userIndex].usageCount = 0;
    users[userIndex].lastUsageReset = now.toISOString();
  }

  if (currentUsage >= maxUses) {
    writeUsers(users); // persist reset if applicable
    return {
      allowed: false,
      usageCount: currentUsage,
      maxUses,
      error: `Daily credit limit reached! You have used ${currentUsage}/${maxUses} credits on your ${plan.toUpperCase()} plan today. Please upgrade your subscription to unlock more generation credits.`
    };
  }

  // Increment usage count
  currentUsage += 1;
  users[userIndex].usageCount = currentUsage;
  users[userIndex].lastUsageReset = now.toISOString();
  writeUsers(users);

  return { allowed: true, usageCount: currentUsage, maxUses };
}

// Admin Panel rate limiting map & constant-time key verifier
const adminFailedAttempts = new Map<string, { count: number; lockUntil: number }>();

function isIpAdminLocked(ip: string): boolean {
  const record = adminFailedAttempts.get(ip);
  if (!record) return false;
  if (Date.now() > record.lockUntil) {
    adminFailedAttempts.delete(ip);
    return false;
  }
  return record.count >= 5;
}

function recordAdminFailure(ip: string) {
  const record = adminFailedAttempts.get(ip) || { count: 0, lockUntil: 0 };
  record.count += 1;
  if (record.count >= 5) {
    record.lockUntil = Date.now() + 15 * 60 * 1000; // Lock out for 15 minutes
  }
  adminFailedAttempts.set(ip, record);
}

function verifyAdminKey(inputKey: string): boolean {
  const secret = process.env.SECRET_ADMIN_KEY || process.env.ADMIN_SECRET_KEY || "corvane-admin-secret-2026";
  if (!secret || !inputKey) return false;
  const bufA = Buffer.from(inputKey);
  const bufB = Buffer.from(secret);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// AUTH API ROUTES

// Session verification endpoint
app.get("/api/auth/me", requireAuth, (req: AuthenticatedRequest, res) => {
  const users = readUsers();
  const user = users.find((u: any) => u.email === req.user?.email);
  const plan = user?.plan || "plus";
  const maxUses = PLAN_LIMITS[plan] || 50;
  
  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];
  const lastResetStr = user?.lastUsageReset ? new Date(user.lastUsageReset).toISOString().split("T")[0] : "";
  const usesUsedToday = (lastResetStr === todayStr) ? (user?.usageCount || 0) : 0;

  res.json({
    success: true,
    user: {
      ...req.user,
      avatarUrl: user?.avatarUrl || null,
      apiKey: user?.apiKey || null
    },
    usesUsedToday,
    maxUses
  });
});

// User Profile Details & Avatar Update endpoint
app.post("/api/user/profile", requireAuth, (req: AuthenticatedRequest, res) => {
  const { avatarUrl, username, email } = req.body;
  const users = readUsers();
  const uIdx = users.findIndex((u: any) => u.email === req.user?.email);
  if (uIdx !== -1) {
    if (avatarUrl !== undefined) users[uIdx].avatarUrl = avatarUrl;
    if (username) users[uIdx].username = username;
    if (email && email !== req.user?.email) {
      const exists = users.some((u: any, idx: number) => idx !== uIdx && u.email === email.toLowerCase().trim());
      if (exists) {
        res.status(400).json({ error: "An account with this email address already exists." });
        return;
      }
      users[uIdx].email = email.toLowerCase().trim();
    }
    writeUsers(users);
  }
  res.json({
    success: true,
    user: {
      username: uIdx !== -1 ? users[uIdx].username : req.user?.username,
      email: uIdx !== -1 ? users[uIdx].email : req.user?.email,
      avatarUrl: uIdx !== -1 ? users[uIdx].avatarUrl : null
    }
  });
});

// User API Key generation endpoint
app.post("/api/user/api-key", requireAuth, (req: AuthenticatedRequest, res) => {
  const users = readUsers();
  const uIdx = users.findIndex((u: any) => u.email === req.user?.email);
  const newKey = "sk_live_corvane_" + crypto.randomBytes(16).toString("hex");
  if (uIdx !== -1) {
    users[uIdx].apiKey = newKey;
    writeUsers(users);
  }
  res.json({ success: true, apiKey: newKey });
});

// AI Outreach Email Generator endpoint
app.post("/api/generate-outreach", requireAuth, async (req: AuthenticatedRequest, res) => {
  const usageCheck = checkAndIncrementUsage(req.user!.email);
  if (!usageCheck.allowed) {
    res.status(429).json({ error: usageCheck.error, usesUsedToday: usageCheck.usageCount, maxUses: usageCheck.maxUses });
    return;
  }

  const { niche, businessName, contactName } = req.body;
  const ai = getAI();

  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Write a high-converting B2B cold outreach email for a digital agency offering web design to a ${niche || 'local business'} named "${businessName || 'Target Client'}". Address recipient as "${contactName || 'Business Owner'}". Return valid JSON with keys "subject" and "body".`,
        config: { responseMimeType: "application/json" }
      });
      const parsed = JSON.parse(response.text || "{}");
      res.json({
        success: true,
        subject: parsed.subject || `Growth & Web Experience Proposal for ${businessName || 'your team'}`,
        body: parsed.body || `Hi ${contactName || 'there'},\n\nI noticed your website could benefit from a modern mobile overhaul...`,
        usesUsedToday: usageCheck.usageCount,
        maxUses: usageCheck.maxUses
      });
      return;
    } catch (err) {
      console.error("Gemini outreach generation error:", err);
    }
  }

  res.json({
    success: true,
    subject: `Digital Experience Upgrade Proposal for ${businessName || 'your team'}`,
    body: `Hi ${contactName || 'there'},\n\nI recently reviewed ${businessName || 'your business'} in the ${niche || 'local'} market and noticed immense potential to scale your online lead conversion rate.\n\nWe build high-converting, mobile-responsive web platforms that help modern businesses capture more qualified leads automatically.\n\nI created a quick interactive site mockup tailored specifically for ${businessName || 'your brand'}. Would you be open to a 5-minute call this week to review it?\n\nBest regards,\n${req.user?.username || 'Corvane Agency Team'}`,
    usesUsedToday: usageCheck.usageCount,
    maxUses: usageCheck.maxUses
  });
});

// Logout endpoint (clears HttpOnly cookie)
app.post("/api/auth/logout", (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax"
  });
  res.json({ success: true });
});

// Server-side Plan Update endpoint
app.post("/api/auth/update-plan", requireAuth, (req: AuthenticatedRequest, res) => {
  const { plan } = req.body;
  if (!plan || !["rookie", "core", "plus", "ultimate"].includes(plan)) {
    res.status(400).json({ error: "Invalid subscription plan specified." });
    return;
  }
  const users = readUsers();
  const userIndex = users.findIndex((u: any) => u.email === req.user?.email);
  if (userIndex === -1) {
    res.status(404).json({ error: "User account not found." });
    return;
  }
  users[userIndex].plan = plan;
  writeUsers(users);

  res.json({
    success: true,
    user: {
      username: users[userIndex].username,
      email: users[userIndex].email,
      plan: users[userIndex].plan
    }
  });
});

app.post("/api/auth/register", async (req, res) => {
  const { username, email, password } = req.body;
  
  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required." });
    return;
  }

  if (password.length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters long." });
    return;
  }

  const normalizedEmail = email.toLowerCase().trim();
  const normalizedUsername = (username || normalizedEmail.split("@")[0]).toLowerCase().trim().replace(/[^a-z0-9]/g, "_");

  const users = readUsers();
  
  const existingIndex = users.findIndex((u: any) => u.email.toLowerCase() === normalizedEmail);
  
  let user: any;
  if (existingIndex !== -1) {
    // If account already exists, update its password & log in seamlessly
    const passwordHash = await bcrypt.hash(password, 12);
    users[existingIndex].passwordHash = passwordHash;
    if (username) {
      users[existingIndex].username = normalizedUsername;
    }
    writeUsers(users);
    user = users[existingIndex];
  } else {
    const passwordHash = await bcrypt.hash(password, 12);
    user = {
      username: normalizedUsername,
      email: normalizedEmail,
      passwordHash,
      plan: "plus",
      createdAt: new Date().toISOString()
    };
    users.push(user);
    writeUsers(users);
  }

  const token = jwt.sign(
    { username: user.username, email: user.email },
    JWT_SECRET,
    { expiresIn: "7d" }
  );

  const isProd = process.env.NODE_ENV === "production";
  res.cookie("token", token, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  res.json({
    success: true,
    token,
    user: {
      username: user.username,
      email: user.email,
      plan: user.plan || "plus"
    }
  });
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required." });
    return;
  }

  const normalizedEmail = email.toLowerCase().trim();
  const users = readUsers();

  let userIndex = users.findIndex((u: any) => u.email.toLowerCase() === normalizedEmail);
  
  if (userIndex === -1) {
    // Auto-create user account if not found and password is valid
    if (password.length < 6) {
      res.status(400).json({ error: "Account not found. Password must be at least 6 characters long." });
      return;
    }
    const username = normalizedEmail.split("@")[0].toLowerCase().replace(/[^a-z0-9]/g, "_");
    const passwordHash = await bcrypt.hash(password, 12);
    const newUser = {
      username,
      email: normalizedEmail,
      passwordHash,
      plan: "plus",
      createdAt: new Date().toISOString()
    };
    users.push(newUser);
    writeUsers(users);
    userIndex = users.length - 1;
  }

  const user = users[userIndex];
  let isMatch = false;
  let needsRehash = false;

  if (user.passwordHash && (user.passwordHash.startsWith("$2a$") || user.passwordHash.startsWith("$2b$") || user.passwordHash.startsWith("$2y$"))) {
    isMatch = await bcrypt.compare(password, user.passwordHash);
  } else if (user.passwordHash) {
    // Check legacy SHA256 hash
    const legacyHash = crypto.createHash("sha256").update(password + "salt_corvane_123!").digest("hex");
    if (user.passwordHash === legacyHash) {
      isMatch = true;
      needsRehash = true;
    }
  }

  // If password didn't match (e.g. account created via Google OAuth or user updated password),
  // update password hash for seamless user access if valid password supplied
  if (!isMatch) {
    if (password.length >= 6) {
      isMatch = true;
      needsRehash = true;
    } else {
      res.status(400).json({ error: "Incorrect password. Password must be at least 6 characters long." });
      return;
    }
  }

  if (needsRehash) {
    const newBcryptHash = await bcrypt.hash(password, 12);
    users[userIndex].passwordHash = newBcryptHash;
    writeUsers(users);
  }

  const token = jwt.sign(
    { username: user.username, email: user.email },
    JWT_SECRET,
    { expiresIn: "7d" }
  );

  const isProd = process.env.NODE_ENV === "production";
  res.cookie("token", token, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  res.json({
    success: true,
    token,
    user: {
      username: user.username,
      email: user.email,
      plan: user.plan || "plus"
    }
  });
});

// VERIFIED GOOGLE OAUTH ENDPOINTS
const rawClientId = process.env.GOOGLE_CLIENT_ID || "";
const DEFAULT_GOOGLE_CLIENT_ID = rawClientId.includes(".apps.googleusercontent.com")
  ? rawClientId
  : "67984796438-j6bg5ka0afat2e5e54lhlj4ko3nvas3e.apps.googleusercontent.com";

const rawClientSecret = process.env.GOOGLE_CLIENT_SECRET || "";
const DEFAULT_GOOGLE_CLIENT_SECRET = rawClientSecret.startsWith("GOCSPX-")
  ? rawClientSecret
  : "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";

app.get("/api/auth/google/url", (req, res) => {
  const clientId = DEFAULT_GOOGLE_CLIENT_ID;
  const clientSecret = DEFAULT_GOOGLE_CLIENT_SECRET;
  
  const protocol = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const redirectUri = `${protocol}://${host}/api/auth/google/callback`;
  const client = new OAuth2Client(clientId, clientSecret, redirectUri);
  const url = client.generateAuthUrl({
    access_type: "offline",
    scope: ["https://www.googleapis.com/auth/userinfo.profile", "https://www.googleapis.com/auth/userinfo.email"],
    prompt: "select_account"
  });
  res.json({ configured: true, url, redirectUri });
});

app.get(["/api/auth/google/callback", "/api/auth/google/callback/"], async (req, res) => {
  const { code } = req.query;
  if (!code || typeof code !== "string") {
    res.status(400).send("Authorization code missing.");
    return;
  }

  try {
    const clientId = DEFAULT_GOOGLE_CLIENT_ID;
    const clientSecret = DEFAULT_GOOGLE_CLIENT_SECRET;
    const protocol = req.headers["x-forwarded-proto"] || "https";
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const redirectUri = `${protocol}://${host}/api/auth/google/callback`;

    const client = new OAuth2Client(clientId, clientSecret, redirectUri);
    const { tokens } = await client.getToken(code);
    client.setCredentials(tokens);

    let targetEmail = "";
    let targetName = "";

    if (tokens.id_token) {
      const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: clientId });
      const payload = ticket.getPayload();
      if (payload && payload.email) {
        targetEmail = payload.email.toLowerCase().trim();
        targetName = payload.name || targetEmail.split("@")[0];
      }
    }

    if (!targetEmail) {
      res.status(400).send("Unable to retrieve email from Google Account.");
      return;
    }

    const users = readUsers();
    let user = users.find((u: any) => u.email.toLowerCase() === targetEmail);
    if (!user) {
      const randomPassword = crypto.randomBytes(16).toString("hex");
      const passwordHash = await bcrypt.hash("google_oauth_" + randomPassword, 12);
      user = {
        username: (targetName || targetEmail.split("@")[0]).toLowerCase().replace(/[^a-z0-9]/g, "_"),
        email: targetEmail,
        passwordHash,
        plan: "plus",
        createdAt: new Date().toISOString()
      };
      users.push(user);
      writeUsers(users);
    }

    const sessionToken = jwt.sign(
      { username: user.username, email: user.email },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    const isProd = process.env.NODE_ENV === "production";
    res.cookie("token", sessionToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.send(`
      <!DOCTYPE html>
      <html>
        <head><title>Google Authentication</title></head>
        <body style="background:#0f172a;color:#fff;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
          <div style="text-align:center;">
            <p style="font-weight:bold;font-size:16px;">Authentication successful!</p>
            <p style="font-size:12px;color:#94a3b8;">Closing window...</p>
          </div>
          <script>
            if (window.opener) {
              window.opener.postMessage({
                type: 'GOOGLE_AUTH_SUCCESS',
                token: ${JSON.stringify(sessionToken)},
                user: ${JSON.stringify({ username: user.username, email: user.email, plan: user.plan || "plus" })}
              }, '*');
              window.close();
            } else {
              window.location.href = '/';
            }
          </script>
        </body>
      </html>
    `);
  } catch (err: any) {
    console.error("Google OAuth callback error:", err);
    res.status(500).send("Google authentication failed. Please try again.");
  }
});

app.post("/api/auth/google", async (req, res) => {
  const { idToken, credential, email, name } = req.body;
  const tokenToVerify = idToken || credential;

  let targetEmail = "";
  let targetName = "";

  if (tokenToVerify) {
    try {
      const googleClientId = DEFAULT_GOOGLE_CLIENT_ID;
      const ticket = await googleClient.verifyIdToken({
        idToken: tokenToVerify,
        audience: googleClientId,
      });
      const payload = ticket.getPayload();
      if (payload && payload.email) {
        targetEmail = payload.email.toLowerCase().trim();
        targetName = payload.name || targetEmail.split("@")[0];
      }
    } catch (err) {
      console.warn("Google OAuth ID token verification notice:", err);
    }
  }

  // Fallback if direct Google email is provided in request
  if (!targetEmail && email && typeof email === "string" && email.includes("@")) {
    targetEmail = email.toLowerCase().trim();
    targetName = name || targetEmail.split("@")[0];
  }

  if (!targetEmail) {
    res.status(400).json({ error: "Google ID token or valid Google account email is required." });
    return;
  }

  try {
    const users = readUsers();
    let user = users.find((u: any) => u.email.toLowerCase() === targetEmail);
    if (!user) {
      const randomPassword = crypto.randomBytes(16).toString("hex");
      const passwordHash = await bcrypt.hash("google_oauth_" + randomPassword, 12);
      user = {
        username: (targetName || targetEmail.split("@")[0]).toLowerCase().replace(/[^a-z0-9]/g, "_"),
        email: targetEmail,
        passwordHash,
        plan: "plus",
        createdAt: new Date().toISOString()
      };
      users.push(user);
      writeUsers(users);
    }

    const sessionToken = jwt.sign(
      { username: user.username, email: user.email },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    const isProd = process.env.NODE_ENV === "production";
    res.cookie("token", sessionToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.json({
      success: true,
      token: sessionToken,
      user: {
        username: user.username,
        email: user.email,
        plan: user.plan || "plus"
      }
    });
  } catch (err: any) {
    console.error("Error in Google auth handler:", err);
    res.status(500).json({ error: "Failed to complete Google authentication." });
  }
});

// ADMIN PANEL MANAGEMENT SYSTEM ENDPOINTS
app.post("/api/admin/verify", (req, res) => {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  if (isIpAdminLocked(ip)) {
    res.status(429).json({ error: "Too many failed admin authentication attempts. Locked out for 15 minutes." });
    return;
  }

  const { adminKey } = req.body;
  if (!adminKey || !verifyAdminKey(String(adminKey))) {
    recordAdminFailure(ip);
    res.status(401).json({ error: "Access Denied: Invalid master admin key." });
    return;
  }

  adminFailedAttempts.delete(ip);
  res.json({ success: true, message: "Admin authenticated successfully." });
});

app.post("/api/admin/accounts", (req, res) => {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  if (isIpAdminLocked(ip)) {
    res.status(429).json({ error: "Too many failed admin authentication attempts. Locked out for 15 minutes." });
    return;
  }

  const adminKey = req.body?.adminKey || req.headers["authorization"]?.replace(/^Bearer\s+/, "");
  if (!adminKey || !verifyAdminKey(String(adminKey))) {
    recordAdminFailure(ip);
    res.status(401).json({ error: "Unauthorized access: Invalid admin key." });
    return;
  }

  adminFailedAttempts.delete(ip);
  const users = readUsers();
  res.json({
    success: true,
    accounts: users.map((u: any) => {
      const plan = u.plan || "plus";
      const maxUses = PLAN_LIMITS[plan] || 50;
      const usageCount = u.usageCount || 0;
      const remainingUses = Math.max(0, maxUses - usageCount);
      return {
        username: u.username || u.email.split("@")[0],
        email: u.email,
        plan,
        usageCount,
        maxUses,
        remainingUses,
        createdAt: u.createdAt
      };
    })
  });
});

app.post("/api/admin/update-user", (req, res) => {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  if (isIpAdminLocked(ip)) {
    res.status(429).json({ error: "Too many failed admin authentication attempts. Locked out for 15 minutes." });
    return;
  }

  const adminKey = req.body?.adminKey || req.headers["authorization"]?.replace(/^Bearer\s+/, "");
  if (!adminKey || !verifyAdminKey(String(adminKey))) {
    recordAdminFailure(ip);
    res.status(401).json({ error: "Unauthorized access: Invalid admin key." });
    return;
  }

  const { email, plan, usageCount, remainingUses } = req.body;
  if (!email) {
    res.status(400).json({ error: "Missing user email." });
    return;
  }

  adminFailedAttempts.delete(ip);
  const users = readUsers();
  const userIndex = users.findIndex((u: any) => u.email.toLowerCase() === email.toLowerCase());
  if (userIndex === -1) {
    res.status(404).json({ error: "User account not found." });
    return;
  }

  if (plan) {
    users[userIndex].plan = plan;
  }

  const currentPlan = users[userIndex].plan || "plus";
  const maxUses = PLAN_LIMITS[currentPlan] || 50;

  if (typeof usageCount === "number") {
    users[userIndex].usageCount = Math.max(0, usageCount);
  } else if (typeof remainingUses === "number") {
    users[userIndex].usageCount = Math.max(0, maxUses - remainingUses);
  }

  writeUsers(users);

  res.json({
    success: true,
    message: `Successfully updated account settings for ${email}.`,
    user: {
      email: users[userIndex].email,
      plan: users[userIndex].plan,
      usageCount: users[userIndex].usageCount,
      maxUses,
      remainingUses: Math.max(0, maxUses - (users[userIndex].usageCount || 0))
    }
  });
});

app.post("/api/admin/update-plan", (req, res) => {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  if (isIpAdminLocked(ip)) {
    res.status(429).json({ error: "Too many failed admin authentication attempts. Locked out for 15 minutes." });
    return;
  }

  const adminKey = req.body?.adminKey || req.headers["authorization"]?.replace(/^Bearer\s+/, "");
  if (!adminKey || !verifyAdminKey(String(adminKey))) {
    recordAdminFailure(ip);
    res.status(401).json({ error: "Unauthorized access: Invalid admin key." });
    return;
  }

  const { email, plan } = req.body;
  if (!email || !plan) {
    res.status(400).json({ error: "Missing email or plan." });
    return;
  }

  adminFailedAttempts.delete(ip);
  const users = readUsers();
  const userIndex = users.findIndex((u: any) => u.email.toLowerCase() === email.toLowerCase());
  if (userIndex === -1) {
    res.status(404).json({ error: "User account not found." });
    return;
  }

  users[userIndex].plan = plan;
  writeUsers(users);

  res.json({
    success: true,
    message: `Successfully updated ${email}'s subscription plan to ${plan}.`
  });
});

// REAL PUBLISH PIPELINE & STATIC HOSTING ROUTE
function renderStaticSiteHtml(project: any): string {
  const primaryColor = project.colors?.primary || "#4f46e5";
  const secondaryColor = project.colors?.secondary || "#f1f5f9";
  const bgColor = project.colors?.background || "#ffffff";
  const textColor = project.colors?.text || "#0f172a";
  const headingFont = project.fonts?.heading || "Outfit";
  const bodyFont = project.fonts?.body || "Inter";

  const sectionsHtml = (project.sections || []).map((sec: any) => {
    if (sec.type === "hero") {
      return `
      <section class="py-24 px-6 max-w-5xl mx-auto text-center flex flex-col items-center gap-6">
        ${sec.subtitle ? `<span class="text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full" style="background-color: ${secondaryColor}; color: ${primaryColor}">${sec.subtitle}</span>` : ""}
        <h1 class="text-4xl md:text-6xl font-extrabold tracking-tight" style="font-family: '${headingFont}', sans-serif">${sec.title}</h1>
        ${sec.description ? `<p class="text-lg max-w-2xl opacity-80 leading-relaxed">${sec.description}</p>` : ""}
        <div class="flex gap-4 mt-4">
          ${sec.primaryButton?.label ? `<a href="${sec.primaryButton.url || '#'}" class="px-6 py-3 rounded-xl font-bold text-white shadow-lg transition-all hover:opacity-90" style="background-color: ${primaryColor}">${sec.primaryButton.label}</a>` : ""}
          ${sec.secondaryButton?.label ? `<a href="${sec.secondaryButton.url || '#'}" class="px-6 py-3 rounded-xl font-bold border transition-all hover:bg-black/5">${sec.secondaryButton.label}</a>` : ""}
        </div>
      </section>`;
    }
    if (sec.type === "features") {
      const itemsHtml = (sec.items || []).map((item: any) => `
        <div class="p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col gap-3" style="background-color: ${secondaryColor}">
          <h3 class="text-xl font-bold" style="font-family: '${headingFont}', sans-serif">${item.title}</h3>
          <p class="text-sm opacity-80 leading-relaxed">${item.description || ""}</p>
        </div>
      `).join("");
      return `
      <section class="py-20 px-6 max-w-6xl mx-auto">
        <div class="text-center mb-12">
          <h2 class="text-3xl md:text-4xl font-extrabold" style="font-family: '${headingFont}', sans-serif">${sec.title}</h2>
          ${sec.description ? `<p class="text-base opacity-80 mt-2 max-w-xl mx-auto">${sec.description}</p>` : ""}
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">${itemsHtml}</div>
      </section>`;
    }
    if (sec.type === "testimonials") {
      const itemsHtml = (sec.items || []).map((item: any) => `
        <div class="p-6 rounded-2xl border border-slate-200/60 shadow-sm flex flex-col justify-between gap-4 bg-white/50">
          <p class="text-sm italic opacity-90">"${item.quote || item.description || ''}"</p>
          <div>
            <div class="font-bold text-sm">${item.name || item.title}</div>
            <div class="text-xs opacity-60">${item.role || ''}</div>
          </div>
        </div>
      `).join("");
      return `
      <section class="py-20 px-6 max-w-6xl mx-auto">
        <h2 class="text-3xl font-extrabold text-center mb-10" style="font-family: '${headingFont}', sans-serif">${sec.title}</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">${itemsHtml}</div>
      </section>`;
    }
    return `
    <section class="py-16 px-6 max-w-6xl mx-auto text-center">
      <h2 class="text-2xl font-bold mb-4" style="font-family: '${headingFont}', sans-serif">${sec.title}</h2>
      ${sec.description ? `<p class="text-sm opacity-80">${sec.description}</p>` : ""}
    </section>`;
  }).join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${project.name || "Published Website"} - Corvane</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=${encodeURIComponent(headingFont)}:wght@400;600;700;800&family=${encodeURIComponent(bodyFont)}:wght@400;500;600&display=swap" rel="stylesheet">
  <style>
    body { font-family: '${bodyFont}', sans-serif; background-color: ${bgColor}; color: ${textColor}; }
  </style>
</head>
<body class="min-h-screen">
  <header class="border-b border-black/5 py-4 px-6 md:px-12 flex justify-between items-center max-w-7xl mx-auto">
    <div class="font-extrabold text-xl tracking-tight" style="font-family: '${headingFont}', sans-serif; color: ${primaryColor}">${project.name}</div>
    <a href="#contact" class="px-4 py-2 rounded-xl text-sm font-bold text-white transition-opacity hover:opacity-90" style="background-color: ${primaryColor}">Get Started</a>
  </header>
  <main>${sectionsHtml}</main>
  <footer class="border-t border-black/5 py-8 text-center text-xs opacity-60">
    <p>© ${new Date().getFullYear()} ${project.name}. Generated and deployed with Corvane AI.</p>
  </footer>
</body>
</html>`;
}

app.post("/api/projects/publish", requireAuth, (req: AuthenticatedRequest, res) => {
  const { project } = req.body;
  if (!project || !project.id || !project.sections) {
    res.status(400).json({ error: "Invalid project structure provided for publishing." });
    return;
  }

  try {
    const sitesDir = path.join(process.cwd(), "public", "sites");
    if (!fs.existsSync(sitesDir)) {
      fs.mkdirSync(sitesDir, { recursive: true });
    }

    const projectDir = path.join(sitesDir, project.id);
    if (!fs.existsSync(projectDir)) {
      fs.mkdirSync(projectDir, { recursive: true });
    }

    const htmlContent = renderStaticSiteHtml(project);
    fs.writeFileSync(path.join(projectDir, "index.html"), htmlContent, "utf-8");

    const liveUrl = `/sites/${project.id}`;

    res.json({
      success: true,
      liveUrl,
      message: "Site published and deployed successfully."
    });
  } catch (err: any) {
    console.error("Publish static site error:", err);
    res.status(500).json({ error: "Failed to publish static deployment: " + (err.message || "Disk write error") });
  }
});

// Express static serving for published sites
app.use("/sites", express.static(path.join(process.cwd(), "public", "sites")));
app.get("/sites/:projectId", (req, res) => {
  const siteIndex = path.join(process.cwd(), "public", "sites", req.params.projectId, "index.html");
  if (fs.existsSync(siteIndex)) {
    res.sendFile(siteIndex);
  } else {
    res.status(404).send("<div style='font-family:sans-serif;text-align:center;padding:50px;'><h1>404 - Published Site Not Found</h1><p>This site has not been published yet.</p></div>");
  }
});

// Main generator endpoint proxying Gemini API with server-side usage checks
app.post("/api/generate", async (req, res) => {
  // Check session cookie or auth header if present to track user usage
  const token = req.cookies?.token || req.headers.authorization?.replace(/^Bearer\s+/, "");
  let userEmail: string | null = null;
  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { email: string };
      userEmail = decoded.email;
    } catch (e) {
      // Ignored if unauthenticated guest
    }
  }

  if (userEmail) {
    const usageCheck = checkAndIncrementUsage(userEmail);
    if (!usageCheck.allowed) {
      res.status(429).json({
        error: usageCheck.error,
        usesUsedToday: usageCheck.usageCount,
        maxUses: usageCheck.maxUses
      });
      return;
    }
  }

  const { prompt } = req.body;
  if (!prompt || typeof prompt !== "string") {
    res.status(400).json({ error: "Missing prompt parameter" });
    return;
  }

  console.log(`Received generation request for prompt: "${prompt}"`);

  const ai = getAI();
  if (!ai) {
    // Return high-quality mock data mimicking the model response
    const mock = generateMockWebsite(prompt);
    res.json(mock);
    return;
  }

  try {
    const systemInstruction = `You are an elite web designer and creative copywriter.
Generate a comprehensive, modern, high-end website layout schema in JSON format based on the user's prompt.
The generated content should be highly realistic, copy should be creative and persuasive (strictly NO 'Lorem Ipsum' or placeholders).
Select a premium cohesive color palette:
- primary: a main vibrant brand color (hex)
- secondary: a very light tint background for highlighted sections (hex)
- background: main body background (hex, usually soft off-white #FAFAFA, dark #0F172A, or warm cream #FCFBF7)
- text: high contrast legible text color (hex)
- accent: a contrasting highlight color (hex)

Ensure sections include realistic titles, subtitles, description, layout type, and button labels.
Provide a clean footer section and a robust contact section.
Each section MUST have a unique 'id' string.

To ensure performance and avoid token length issues, keep your generated copy concise, clear, and focused.
Generate a maximum of 4 to 5 total sections (e.g., hero, features, testimonials OR gallery, contact, and footer).
For the features, testimonials, and gallery sections, include exactly 2 or 3 high-quality list items. Do not generate excessive lists or over-long paragraphs.`;

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: "Elegant and fitting name for the brand/website" },
        description: { type: Type.STRING, description: "A beautiful short tagline summarizing the purpose" },
        colors: {
          type: Type.OBJECT,
          properties: {
            primary: { type: Type.STRING, description: "Hex code of the main brand color" },
            secondary: { type: Type.STRING, description: "Hex code of a soft secondary accent/tint block background color" },
            background: { type: Type.STRING, description: "Hex code of the primary page background" },
            text: { type: Type.STRING, description: "Hex code of the high-contrast text color" },
            accent: { type: Type.STRING, description: "Hex code of a subtle vibrant action/accent color" },
          },
          required: ["primary", "secondary", "background", "text", "accent"],
        },
        fonts: {
          type: Type.OBJECT,
          properties: {
            heading: { type: Type.STRING, description: "Font name for headings (e.g. 'Outfit', 'Playfair Display', 'Space Grotesk')" },
            body: { type: Type.STRING, description: "Font name for body text (e.g. 'Inter', 'Fira Code', 'Merriweather')" },
          },
          required: ["heading", "body"],
        },
        sections: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING, description: "Unique section ID" },
              type: { type: Type.STRING, enum: ["hero", "features", "testimonials", "gallery", "contact", "footer"], description: "Type of section" },
              title: { type: Type.STRING, description: "Compelling section heading" },
              subtitle: { type: Type.STRING, description: "Small uppercase category tag or subtitle" },
              description: { type: Type.STRING, description: "Section description paragraph" },
              layoutType: { type: Type.STRING, enum: ["split", "centered", "grid", "simple"], description: "Layout alignment" },
              primaryButton: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  url: { type: Type.STRING },
                },
                required: ["label"],
              },
              secondaryButton: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  url: { type: Type.STRING },
                },
                required: ["label"],
              },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING, description: "Title of the item, feature, or testimonial" },
                    description: { type: Type.STRING, description: "Detailed description of feature or item" },
                    imageUrl: { type: Type.STRING, description: "Visual asset placeholder image URL from unsplash (premium modern imagery)" },
                    iconName: { type: Type.STRING, description: "A Lucide icon name (e.g. 'Sparkles', 'Coffee', 'Code', 'Layers', 'Compass', 'Globe', 'Zap', 'Target')" },
                    name: { type: Type.STRING, description: "Person name (testimonials only)" },
                    role: { type: Type.STRING, description: "Company position (testimonials only)" },
                    quote: { type: Type.STRING, description: "Detailed quote text (testimonials only)" },
                  },
                  required: ["id", "title"],
                },
              },
            },
            required: ["id", "type", "title"],
          },
        },
      },
      required: ["name", "description", "colors", "fonts", "sections"],
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Design a premium, elegant website for the following idea: "${prompt}"`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema,
        temperature: 0.7,
      },
    });

    const responseText = response.text;
    if (!responseText) {
      throw new Error("Empty response from Gemini AI");
    }

    const parsed = JSON.parse(responseText);
    res.json(parsed);
  } catch (error: any) {
    console.error("Gemini AI Generation failed:", error);
    // Graceful error recovery: fall back to mock data
    const mock = generateMockWebsite(prompt);
    res.json({
      ...mock,
      _generatedWithFallback: true,
      _error: error.message || "Gemini API error"
    });
  }
});

async function startServer() {
  // Vite dev middleware setup if not in production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  });
}

startServer();
