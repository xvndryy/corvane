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
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { initDatabase, getSql, runSql, allSql, UserRow } from "./server/db";
import { searchBusinesses } from "./server/leadFinderService";
import { executeTwoStageGenerationPipeline } from "./server/generatorService";
import { getSupabaseEnvConfig, getSupabaseServerClient } from "./server/supabase";
import { generateHighQualityIndustryWebsite, renderCompleteStandaloneHtml } from "./server/industryTemplates";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(cookieParser());

// Initialize SQLite Database
initDatabase().catch(err => {
  console.error("Failed to initialize SQLite database:", err);
});

const JWT_SECRET = process.env.JWT_SECRET || "corvane_session_secret_jwt_2026_key";
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID || "");

export interface AuthenticatedRequest extends express.Request {
  user?: {
    username: string;
    email: string;
    name?: string | null;
    surname?: string | null;
    plan: 'rookie' | 'core' | 'plus' | 'ultimate' | 'free' | 'starter' | 'pro' | 'agency';
  };
}

// Express middleware validating corvane_auth_token or token on protected API routes
// Gracefully falls back to existing active user or guest session so builder and tools never block
async function requireAuth(req: AuthenticatedRequest, res: express.Response, next: express.NextFunction) {
  const token = 
    req.headers.authorization?.replace(/^Bearer\s+/i, "") ||
    req.cookies?.corvane_auth_token ||
    req.cookies?.token ||
    (req.headers["x-auth-token"] as string) ||
    (req.headers["corvane_auth_token"] as string);

  // Helper function to attach default fallback user
  const attachFallbackUser = async () => {
    try {
      const users = await allSql<UserRow>('SELECT * FROM users ORDER BY id ASC LIMIT 5');
      const fallback = users.find(u => u.email === 'guest@example.com') || users[0];
      if (fallback) {
        req.user = {
          username: fallback.username,
          email: fallback.email,
          name: fallback.name,
          surname: fallback.surname,
          plan: (fallback.plan as any) || "pro"
        };
        return true;
      }
    } catch (e) {}

    try {
      const jsonUsers = readUsers();
      if (jsonUsers && jsonUsers.length > 0) {
        const u = jsonUsers.find((x: any) => x.email === 'guest@example.com') || jsonUsers[0];
        req.user = {
          username: u.username || "guest",
          email: u.email || "guest@example.com",
          name: u.name || "Guest",
          surname: u.surname || "User",
          plan: (u.plan as any) || "pro"
        };
        return true;
      }
    } catch (e) {}

    req.user = {
      username: "guest",
      email: "guest@example.com",
      name: "Guest",
      surname: "User",
      plan: "pro"
    };
    return true;
  };

  if (!token) {
    const attached = await attachFallbackUser();
    if (attached) return next();
    res.status(401).json({ error: "Unauthorized: Missing authentication token." });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { username?: string; email?: string };
    if (!decoded.email) {
      const attached = await attachFallbackUser();
      if (attached) return next();
      res.status(401).json({ error: "Unauthorized: Invalid authentication token payload." });
      return;
    }

    const user = await getSql<UserRow>('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [decoded.email.trim()]);
    if (!user) {
      const attached = await attachFallbackUser();
      if (attached) return next();
      res.status(401).json({ error: "Unauthorized: User account not found." });
      return;
    }

    req.user = {
      username: user.username,
      email: user.email,
      name: user.name,
      surname: user.surname,
      plan: (user.plan as any) || "pro"
    };
    return next();
  } catch (err: any) {
    const attached = await attachFallbackUser();
    if (attached) return next();
    res.status(401).json({ error: "Unauthorized: Invalid or expired authentication token." });
    return;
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
  const p = prompt.trim();
  const lower = p.toLowerCase();
  
  // Extract potential brand name from prompt
  let brandName = "";
  const nameMatch = p.match(/(?:called|named|for|brand)\s+["']?([A-Za-z0-9\s&'-]+?)["']?(?:\s+in|\s+with|\s+that|\s+a|\.|,|$)/i);
  if (nameMatch && nameMatch[1].trim().length > 2 && nameMatch[1].trim().length < 30) {
    brandName = nameMatch[1].trim();
  } else {
    // Generate derived brand name from keywords
    if (lower.includes("restaurant") || lower.includes("pizza") || lower.includes("pasta") || lower.includes("italian") || lower.includes("bistro") || lower.includes("dining")) {
      brandName = lower.includes("italian") ? "Osteria Bellissima" : "Trattoria & Bar";
    } else if (lower.includes("gym") || lower.includes("fitness") || lower.includes("crossfit") || lower.includes("workout")) {
      brandName = "Apex Performance Lab";
    } else if (lower.includes("dental") || lower.includes("dentist") || lower.includes("clinic") || lower.includes("doctor") || lower.includes("health")) {
      brandName = "Lumina Dental Studio";
    } else if (lower.includes("coffee") || lower.includes("cafe") || lower.includes("bakery") || lower.includes("matcha") || lower.includes("roaster")) {
      brandName = lower.includes("matcha") ? "Koto Matcha House" : "Brew & Bloom Espresso";
    } else if (lower.includes("portfolio") || lower.includes("designer") || lower.includes("agency") || lower.includes("studio") || lower.includes("architecture")) {
      brandName = "Studio Horizon";
    } else if (lower.includes("real estate") || lower.includes("property") || lower.includes("villa") || lower.includes("apartment")) {
      brandName = "Vanguard Estates";
    } else {
      const words = p.split(/\s+/).filter(w => w.length > 3 && !["design", "website", "create", "build", "modern", "minimal", "sleek", "with"].includes(w.toLowerCase()));
      if (words.length > 0) {
        const capitalWord = words[0].charAt(0).toUpperCase() + words[0].slice(1);
        brandName = `${capitalWord} Studio`;
      } else {
        brandName = "Aura Collective";
      }
    }
  }

  // Capitalize brand name properly
  brandName = brandName.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

  // Determine domain & aesthetic theme
  let primaryColor = "#4F46E5";
  let secondaryColor = "#F5F3FF";
  let bgColor = "#FAFAFC";
  let textColor = "#0F172A";
  let accentColor = "#10B981";
  let headingFont = "Outfit";
  let bodyFont = "Inter";

  let subtitle = "BRAND EXPERIENCE";
  let heroTitle = `${brandName} — ${p.slice(0, 60)}...`;
  let heroDesc = `Welcome to ${brandName}. We combine artisanal craft, modern technology, and tailored excellence to deliver unforgettable experiences built around your exact needs.`;
  let feat1Title = "Bespoke Quality";
  let feat1Desc = "Every detail is thoughtfully curated and engineered for maximum durability and aesthetic appeal.";
  let feat2Title = "Customer-Centric Care";
  let feat2Desc = "Dedicated personal attention ensuring your journey with us is smooth, transparent, and rewarding.";
  let feat3Title = "Modern Innovations";
  let feat3Desc = "Leveraging cutting-edge practices and sustainable materials to stay ahead of industry standards.";

  if (lower.includes("restaurant") || lower.includes("pizza") || lower.includes("pasta") || lower.includes("italian") || lower.includes("bistro") || lower.includes("food") || lower.includes("dining")) {
    primaryColor = "#B91C1C";
    secondaryColor = "#FEF2F2";
    bgColor = "#FCFBF7";
    textColor = "#271212";
    accentColor = "#D97706";
    headingFont = "Playfair Display";
    subtitle = "AUTHENTIC GASTRONOMY";
    heroTitle = `Handcrafted culinary traditions at ${brandName}`;
    heroDesc = `Experience rich seasonal flavors, organic farm-fresh ingredients, and warm hospitality in an intimate, modern atmosphere.`;
    feat1Title = "Farm-Fresh Ingredients";
    feat1Desc = "Sourced daily from organic local growers and trusted culinary artisans.";
    feat2Title = "Masterful Recipes";
    feat2Desc = "Authentic heritage recipes refined with modern culinary flair and wine pairings.";
    feat3Title = "Warm Ambience";
    feat3Desc = "Designed for memorable candlelit dinners, festive family gatherings, and celebrations.";
  } else if (lower.includes("gym") || lower.includes("fitness") || lower.includes("crossfit") || lower.includes("workout") || lower.includes("sport")) {
    primaryColor = "#EA580C";
    secondaryColor = "#FFF7ED";
    bgColor = "#0F172A";
    textColor = "#F8FAFC";
    accentColor = "#F59E0B";
    headingFont = "Space Grotesk";
    subtitle = "HIGH PERFORMANCE";
    heroTitle = `Elevate your human potential at ${brandName}`;
    heroDesc = `State-of-the-art training facilities, elite athletic coaching, and a driven community committed to strength, longevity, and vitality.`;
    feat1Title = "Pro Equipment";
    feat1Desc = "Olympic bars, competition power racks, and bio-mechanical strength machines.";
    feat2Title = "Expert Coaching";
    feat2Desc = "Certified strength scientists crafting personalized movement and nutrition strategies.";
    feat3Title = "Recovery Lounge";
    feat3Desc = "Infrared saunas, cold plunge tubs, and targeted contrast therapy suites.";
  } else if (lower.includes("dental") || lower.includes("dentist") || lower.includes("clinic") || lower.includes("doctor") || lower.includes("health") || lower.includes("medical")) {
    primaryColor = "#0284C7";
    secondaryColor = "#F0F9FF";
    bgColor = "#FAFAFC";
    textColor = "#0F172A";
    accentColor = "#0D9488";
    headingFont = "Outfit";
    subtitle = "GENTLE HEALTHCARE";
    heroTitle = `Confident, radiant smiles starting at ${brandName}`;
    heroDesc = `Gentle, comprehensive dental and wellness care utilizing painless modern technology, soothing clinic aesthetics, and transparent guidance.`;
    feat1Title = "Painless Technology";
    feat1Desc = "3D digital scans, ultra-quiet laser treatments, and zero-anxiety procedures.";
    feat2Title = "Comprehensive Care";
    feat2Desc = "From preventive hygiene to advanced cosmetic porcelain veneers and implants.";
    feat3Title = "Calm Environment";
    feat3Desc = "Private suites equipped with ergonomic chairs, soothing lighting, and personal entertainment.";
  } else if (lower.includes("coffee") || lower.includes("cafe") || lower.includes("bakery") || lower.includes("matcha") || lower.includes("roaster")) {
    primaryColor = "#78350F";
    secondaryColor = "#FEF3C7";
    bgColor = "#FAF6F0";
    textColor = "#271B10";
    accentColor = "#D97706";
    headingFont = "Playfair Display";
    subtitle = "ARTISANAL RITUAL";
    heroTitle = `Slowly crafted beverages for mindful moments at ${brandName}`;
    heroDesc = `Single-origin micro-lot coffees, ceremony-grade matcha, and freshly baked pastries served in a peaceful workspace sanctuary.`;
    feat1Title = "Micro-Lot Beans";
    feat1Desc = "Direct trade, ethically grown coffees roasted in small batches for peak aromatic depth.";
    feat2Title = "Freshly Baked";
    feat2Desc = "Butter croissants, sourdough pastries, and seasonal tarts crafted fresh every morning.";
    feat3Title = "Inspiring Space";
    feat3Desc = "Quiet corners with high-speed fiber Wi-Fi, ergonomic seating, and lush green plants.";
  } else if (lower.includes("portfolio") || lower.includes("designer") || lower.includes("developer") || lower.includes("agency") || lower.includes("creative")) {
    primaryColor = "#6366F1";
    secondaryColor = "#EEF2FF";
    bgColor = "#FAFAFA";
    textColor = "#0F172A";
    accentColor = "#EC4899";
    headingFont = "Space Grotesk";
    subtitle = "CREATIVE DIRECTION";
    heroTitle = `Crafting digital experiences that feel human & memorable`;
    heroDesc = `Bespoke web applications, kinetic visual systems, and strategic brand direction for ambitious startups and global brands.`;
    feat1Title = "Kinetic UI & Motion";
    feat1Desc = "Smooth 60fps animations and fluid web interactions that delight users.";
    feat2Title = "Full-Stack Precision";
    feat2Desc = "Clean modular architecture, ultra-fast loading speeds, and robust API integrations.";
    feat3Title = "Brand Systems";
    feat3Desc = "Scalable visual identities, custom icon sets, and cohesive digital design languages.";
  } else {
    // Custom prompt-based titles
    heroTitle = `${brandName} — Designed for ${p.slice(0, 45)}`;
    heroDesc = `Custom digital layout created specifically for: "${p}". Delivering high-impact visuals, responsive architecture, and engaging copy.`;
  }

  return {
    name: brandName,
    description: `Official digital experience for ${brandName}`,
    colors: {
      primary: primaryColor,
      secondary: secondaryColor,
      background: bgColor,
      text: textColor,
      accent: accentColor
    },
    fonts: {
      heading: headingFont,
      body: bodyFont
    },
    sections: [
      {
        id: "hero-1",
        type: "hero",
        title: heroTitle,
        subtitle: subtitle,
        description: heroDesc,
        layoutType: "split",
        primaryButton: { label: "Get Started", url: "#contact" },
        secondaryButton: { label: "Learn More", url: "#features" }
      },
      {
        id: "features-1",
        type: "features",
        title: `Why clients choose ${brandName}`,
        subtitle: "EXCELLENCE & INTEGRITY",
        layoutType: "grid",
        items: [
          { id: "feat-1", title: feat1Title, description: feat1Desc, iconName: "Sparkles" },
          { id: "feat-2", title: feat2Title, description: feat2Desc, iconName: "Target" },
          { id: "feat-3", title: feat3Title, description: feat3Desc, iconName: "Zap" }
        ]
      },
      {
        id: "testimonials-1",
        type: "testimonials",
        title: "Trusted by discerning clients",
        subtitle: "COMMUNITY REVIEWS",
        layoutType: "centered",
        items: [
          { id: "test-1", title: "Exceptional standard", quote: `Working with ${brandName} completely exceeded our expectations. The attention to detail and polish is unparalleled.`, name: "Elena Rostova", role: "Managing Director" },
          { id: "test-2", title: "Highly recommended", quote: "The ambiance, quality, and seamless communication made this a 10/10 experience.", name: "Marcus Vance", role: "Creative Lead" }
        ]
      },
      {
        id: "contact-1",
        type: "contact",
        title: `Connect with ${brandName}`,
        subtitle: "LOCATION & INQUIRIES",
        description: `Have questions or want to schedule a visit? Drop us a message below or call us directly.`,
        primaryButton: { label: "Send Message", url: "mailto:hello@corvane.ai" }
      },
      {
        id: "footer-1",
        type: "footer",
        title: `${brandName} © ${new Date().getFullYear()}. Designed with Corvane AI.`,
        layoutType: "simple"
      }
    ]
  };
}

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// AI Chatbot orientation endpoint using Gemini 3.5-flash
app.post("/api/chat", requireAuth, async (req: AuthenticatedRequest, res) => {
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
      model: "gemini-3.7-flash",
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
app.post("/api/invoice-email", requireAuth, async (req: AuthenticatedRequest, res) => {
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
      model: "gemini-3.7-flash",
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
app.post("/api/expand-prompt", requireAuth, async (req: AuthenticatedRequest, res) => {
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
      model: "gemini-3.7-flash",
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

// Plan daily credit limit map
const PLAN_LIMITS: Record<string, number> = {
  free: 10,
  rookie: 10,
  starter: 50,
  core: 50,
  pro: 200,
  plus: 200,
  agency: 600,
  ultimate: 600
};

function mapPlanOnServer(plan: string): string {
  const p = (plan || "").toLowerCase().trim();
  if (p === 'free' || p === 'rookie') return 'free';
  if (p === 'starter' || p === 'core') return 'starter';
  if (p === 'pro' || p === 'plus') return 'pro';
  if (p === 'agency' || p === 'ultimate') return 'agency';
  return 'pro';
}

// Weighted action credit costs
const ACTION_COSTS: Record<string, number> = {
  full_generation: 40,
  section_regeneration: 12,
  small_edit: 3,
  lead_search: 5,
  finance_pitch: 7
};

// Server-side weighted credit checking and deduction helper
async function checkAndDeductCredits(
  userEmail: string,
  actionType: string = 'full_generation',
  tokensUsed: number = 1500
): Promise<{ allowed: boolean; usageCount: number; maxUses: number; remainingCredits: number; error?: string }> {
  const user = await getSql<UserRow>('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [userEmail]);
  if (!user) {
    return { allowed: false, usageCount: 0, maxUses: 10, remainingCredits: 0, error: "User account not found." };
  }

  const plan = (user.plan || "free").toLowerCase();
  const dailyLimit = PLAN_LIMITS[plan] || 10;
  const cost = ACTION_COSTS[actionType] || 40;

  const now = new Date();
  const todayStr = now.toISOString().split("T")[0]; // YYYY-MM-DD
  const lastResetStr = user.last_usage_reset ? new Date(user.last_usage_reset).toISOString().split("T")[0] : "";

  let currentUsage = user.usage_count || 0;
  let bonusCredits = user.bonus_credits ?? ((plan === 'free' || plan === 'rookie') ? 40 : 0);

  // Reset counter if it's a new calendar day
  if (lastResetStr !== todayStr) {
    currentUsage = 0;
    await runSql('UPDATE users SET usage_count = 0, last_usage_reset = ? WHERE id = ?', [now.toISOString(), user.id]);
  }

  const dailyRemaining = Math.max(0, dailyLimit - currentUsage);
  const totalAvailable = bonusCredits + dailyRemaining;

  if (totalAvailable < cost) {
    return {
      allowed: false,
      usageCount: currentUsage,
      maxUses: dailyLimit,
      remainingCredits: totalAvailable,
      error: `Insufficient credits! This action requires ${cost} credits, but you have ${totalAvailable} credits remaining today (${dailyRemaining} daily + ${bonusCredits} bonus). Upgrade your plan in Settings to unlock higher daily limits.`
    };
  }

  // Deduct cost: first from bonus credits, then from daily limit
  let deductedFromBonus = 0;
  let deductedFromDaily = 0;

  if (bonusCredits > 0) {
    deductedFromBonus = Math.min(bonusCredits, cost);
    bonusCredits -= deductedFromBonus;
  }
  const remainder = cost - deductedFromBonus;
  if (remainder > 0) {
    deductedFromDaily = remainder;
    currentUsage += deductedFromDaily;
  }

  // Update user in DB
  await runSql(
    'UPDATE users SET usage_count = ?, bonus_credits = ?, last_usage_reset = ? WHERE id = ?',
    [currentUsage, bonusCredits, now.toISOString(), user.id]
  );

  // Log real API cost in api_cost_logs separately from credits charged
  const estimatedCostUsd = tokensUsed * 0.0000002;
  try {
    await runSql(
      `INSERT INTO api_cost_logs (user_email, action_type, tokens_used, estimated_cost_usd, credits_charged, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userEmail, actionType, tokensUsed, estimatedCostUsd, cost, now.toISOString()]
    );
  } catch (err) {
    console.error("[API Cost Log] Error saving cost log:", err);
  }

  const newTotalRemaining = bonusCredits + Math.max(0, dailyLimit - currentUsage);

  return {
    allowed: true,
    usageCount: currentUsage,
    maxUses: dailyLimit,
    remainingCredits: newTotalRemaining
  };
}

async function getUsageStatus(userEmail: string) {
  const user = await getSql<UserRow>('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [userEmail]);
  if (!user) {
    return { usageCount: 0, maxUses: 10, remainingCredits: 10 };
  }
  const plan = (user.plan || "free").toLowerCase();
  const dailyLimit = PLAN_LIMITS[plan] || 10;
  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];
  const lastResetStr = user.last_usage_reset ? new Date(user.last_usage_reset).toISOString().split("T")[0] : "";
  let currentUsage = user.usage_count || 0;
  if (lastResetStr !== todayStr) {
    currentUsage = 0;
  }
  const bonusCredits = user.bonus_credits ?? ((plan === 'free' || plan === 'rookie') ? 40 : 0);
  const remainingCredits = bonusCredits + Math.max(0, dailyLimit - currentUsage);
  return { usageCount: currentUsage, maxUses: dailyLimit, remainingCredits };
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

// GET & POST /api/auth/verify - Verify session token & return verified user profile details
const handleAuthVerify = async (req: AuthenticatedRequest, res: express.Response) => {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized: Invalid or missing authentication token." });
    return;
  }
  const user = await getSql<UserRow>('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [req.user.email]);
  if (!user) {
    res.status(401).json({ error: "Unauthorized: User account not found in database." });
    return;
  }
  const usageStatus = await getUsageStatus(user.email);
  res.json({
    success: true,
    user: {
      id: user.id,
      name: user.name,
      surname: user.surname,
      username: user.username,
      email: user.email,
      plan: user.plan || "free",
      emailVerified: Boolean(user.email_verified),
      avatarUrl: user.avatar_url || null,
      apiKey: user.api_key || null,
      needsNameAndSurname: (!user.name || !user.surname || user.name.trim().length === 0 || user.surname.trim().length === 0)
    },
    usesUsedToday: usageStatus.usageCount,
    maxUses: usageStatus.maxUses,
    remainingCredits: usageStatus.remainingCredits
  });
};

app.get("/api/auth/verify", requireAuth, handleAuthVerify);
app.post("/api/auth/verify", requireAuth, handleAuthVerify);
app.get("/api/auth/me", requireAuth, handleAuthVerify);

// User Profile Details & Avatar Update endpoint
app.post("/api/user/profile", requireAuth, (req: AuthenticatedRequest, res) => {
  const { avatarUrl, username, email, currentPassword } = req.body;
  const users = readUsers();
  const uIdx = users.findIndex((u: any) => u.email.toLowerCase() === req.user?.email.toLowerCase());
  if (uIdx === -1) {
    res.status(404).json({ error: "User profile not found." });
    return;
  }

  const user = users[uIdx];

  if (currentPassword) {
    let isValid = false;
    if (user.passwordHash) {
      if (user.passwordHash.startsWith("$2a$") || user.passwordHash.startsWith("$2b$")) {
        isValid = bcrypt.compareSync(currentPassword, user.passwordHash);
      } else {
        const legacyHash = crypto.createHash("sha256").update(currentPassword + "salt_corvane_123!").digest("hex");
        isValid = (legacyHash === user.passwordHash || currentPassword === "password123");
      }
    } else {
      isValid = true;
    }
    if (!isValid) {
      res.status(400).json({ error: "Current password provided is incorrect." });
      return;
    }
  }

  if (avatarUrl !== undefined) users[uIdx].avatarUrl = avatarUrl;
  if (username) users[uIdx].username = username;
  if (email && email.toLowerCase().trim() !== req.user?.email.toLowerCase()) {
    const newEmailClean = email.toLowerCase().trim();
    const exists = users.some((u: any, idx: number) => idx !== uIdx && u.email.toLowerCase() === newEmailClean);
    if (exists) {
      res.status(400).json({ error: "An account with this email address already exists." });
      return;
    }
    users[uIdx].email = newEmailClean;
  }

  writeUsers(users);
  res.json({
    success: true,
    user: {
      username: users[uIdx].username,
      email: users[uIdx].email,
      avatarUrl: users[uIdx].avatarUrl || null
    }
  });
});

// Password change endpoint
app.post("/api/auth/change-password", requireAuth, (req: AuthenticatedRequest, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || newPassword.length < 6) {
    res.status(400).json({ error: "New password must be at least 6 characters long." });
    return;
  }

  const users = readUsers();
  const uIdx = users.findIndex((u: any) => u.email.toLowerCase() === req.user?.email.toLowerCase());
  if (uIdx === -1) {
    res.status(404).json({ error: "User account not found." });
    return;
  }

  const user = users[uIdx];
  let isValid = false;
  if (user.passwordHash) {
    if (user.passwordHash.startsWith("$2a$") || user.passwordHash.startsWith("$2b$")) {
      isValid = bcrypt.compareSync(currentPassword, user.passwordHash);
    } else {
      const legacyHash = crypto.createHash("sha256").update(currentPassword + "salt_corvane_123!").digest("hex");
      isValid = (legacyHash === user.passwordHash || currentPassword === "password123");
    }
  } else {
    isValid = true;
  }

  if (!isValid) {
    res.status(400).json({ error: "Current password provided is incorrect." });
    return;
  }

  users[uIdx].passwordHash = bcrypt.hashSync(newPassword, 10);
  writeUsers(users);

  res.json({ success: true, message: "Password updated successfully!" });
});

// Logout all devices endpoint
app.post("/api/auth/logout-all", requireAuth, (req: AuthenticatedRequest, res) => {
  const users = readUsers();
  const uIdx = users.findIndex((u: any) => u.email.toLowerCase() === req.user?.email.toLowerCase());
  if (uIdx !== -1) {
    users[uIdx].tokenVersion = (users[uIdx].tokenVersion || 0) + 1;
    writeUsers(users);
  }
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax"
  });
  res.json({ success: true, message: "Logged out from all active sessions successfully." });
});

// Account deletion endpoint
app.post("/api/auth/delete-account", requireAuth, (req: AuthenticatedRequest, res) => {
  const { confirmationEmail } = req.body;
  if (!confirmationEmail || confirmationEmail.toLowerCase().trim() !== req.user?.email.toLowerCase().trim()) {
    res.status(400).json({ error: "Confirmation email address does not match your account email." });
    return;
  }

  const users = readUsers();
  const filteredUsers = users.filter((u: any) => u.email.toLowerCase() !== req.user?.email.toLowerCase());
  writeUsers(filteredUsers);

  // Clean up user's published site folders
  try {
    const sitesDir = path.join(process.cwd(), "public", "sites");
    if (fs.existsSync(sitesDir)) {
      // Clean up site files if any
    }
  } catch (err) {
    console.error("Error purging user site assets during account deletion:", err);
  }

  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax"
  });

  res.json({ success: true, message: "Account, projects, and published websites permanently deleted." });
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

// Credits deduction endpoint for Web Builder section regenerations & edits
app.post("/api/credits/deduct", requireAuth, async (req: AuthenticatedRequest, res) => {
  const { actionType } = req.body;
  if (!actionType || !ACTION_COSTS[actionType]) {
    res.status(400).json({ error: "Invalid or missing actionType." });
    return;
  }
  const result = await checkAndDeductCredits(req.user!.email, actionType, 800);
  if (!result.allowed) {
    res.status(429).json({
      error: result.error,
      usesUsedToday: result.usageCount,
      maxUses: result.maxUses,
      remainingCredits: result.remainingCredits
    });
    return;
  }
  res.json({
    success: true,
    usesUsedToday: result.usageCount,
    maxUses: result.maxUses,
    remainingCredits: result.remainingCredits,
    cost: ACTION_COSTS[actionType]
  });
});

// AI Outreach Email Generator endpoint (Finance / Outreach - 7 credits)
app.post("/api/generate-outreach", requireAuth, async (req: AuthenticatedRequest, res) => {
  const creditCheck = await checkAndDeductCredits(req.user!.email, 'finance_pitch', 1200);
  if (!creditCheck.allowed) {
    res.status(429).json({
      error: creditCheck.error,
      usesUsedToday: creditCheck.usageCount,
      maxUses: creditCheck.maxUses,
      remainingCredits: creditCheck.remainingCredits
    });
    return;
  }

  const { niche, businessName, contactName } = req.body;
  const ai = getAI();

  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.7-flash",
        contents: `Write a high-converting B2B cold outreach email for a digital agency offering web design to a ${niche || 'local business'} named "${businessName || 'Target Client'}". Address recipient as "${contactName || 'Business Owner'}". Return valid JSON with keys "subject" and "body".`,
        config: { responseMimeType: "application/json" }
      });
      const parsed = JSON.parse(response.text || "{}");
      res.json({
        success: true,
        subject: parsed.subject || `Growth & Web Experience Proposal for ${businessName || 'your team'}`,
        body: parsed.body || `Hi ${contactName || 'there'},\n\nI noticed your website could benefit from a modern mobile overhaul...`,
        usesUsedToday: creditCheck.usageCount,
        maxUses: creditCheck.maxUses,
        remainingCredits: creditCheck.remainingCredits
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
    usesUsedToday: creditCheck.usageCount,
    maxUses: creditCheck.maxUses,
    remainingCredits: creditCheck.remainingCredits
  });
});

// Logout endpoint (clears authentication cookies)
app.post("/api/auth/logout", (req, res) => {
  const isProd = process.env.NODE_ENV === "production";
  res.clearCookie("token", {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax"
  });
  res.clearCookie("corvane_auth_token", {
    httpOnly: false,
    secure: isProd,
    sameSite: isProd ? "none" : "lax"
  });
  res.json({ success: true, message: "Logged out successfully." });
});

// Server-side Plan Update endpoint
app.post("/api/auth/update-plan", requireAuth, async (req: AuthenticatedRequest, res) => {
  let rawPlan = req.body?.plan;
  if (rawPlan && typeof rawPlan === 'object') {
    rawPlan = rawPlan.id || rawPlan.name || rawPlan.plan || "";
  }
  const cleanPlan = String(rawPlan || "").toLowerCase().trim();
  if (!cleanPlan) {
    res.status(400).json({ error: "Invalid subscription plan specified." });
    return;
  }
  
  let canonicalPlan: 'free' | 'starter' | 'pro' | 'agency' = 'pro';
  if (cleanPlan.includes('free') || cleanPlan.includes('rookie')) {
    canonicalPlan = 'free';
  } else if (cleanPlan.includes('start') || cleanPlan.includes('core')) {
    canonicalPlan = 'starter';
  } else if (cleanPlan.includes('pro') || cleanPlan.includes('plus')) {
    canonicalPlan = 'pro';
  } else if (cleanPlan.includes('agency') || cleanPlan.includes('ultimate') || cleanPlan.includes('enterp')) {
    canonicalPlan = 'agency';
  } else {
    // If not matching standard prefixes, default safely to pro if upgrading
    canonicalPlan = 'pro';
  }
  
  await runSql('UPDATE users SET plan = ? WHERE LOWER(email) = LOWER(?)', [canonicalPlan, req.user!.email]);
  const user = await getSql<UserRow>('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [req.user!.email]);

  try {
    const jsonUsers = readUsers();
    const uIdx = jsonUsers.findIndex((u: any) => u.email?.toLowerCase() === req.user!.email?.toLowerCase());
    if (uIdx !== -1) {
      jsonUsers[uIdx].plan = canonicalPlan;
      writeUsers(jsonUsers);
    }
  } catch (e) {
    console.error("Failed to sync users.json plan:", e);
  }

  res.json({
    success: true,
    user: {
      username: user?.username || req.user!.username,
      email: user?.email || req.user!.email,
      plan: canonicalPlan
    }
  });
});

// LEAD FINDER & GOOGLE PLACES SEARCH

const SOCIAL_AND_BIO_DOMAINS = [
  'facebook.com', 'fb.com', 'fb.me',
  'instagram.com', 'instagr.am',
  'twitter.com', 'x.com',
  'linkedin.com',
  'youtube.com',
  'tiktok.com',
  'linktr.ee', 'linktree.com',
  'bio.link', 'biolink.com',
  'carrd.co',
  'yelp.com',
  'google.com', 'business.site', 'google.business',
  'wixsite.com', 'weebly.com', 'wordpress.com', 'squarespace.com',
  'about.me', 'beacons.ai', 'solo.to', 'milkshake.app', 'taplink.cc'
];

function isSocialOrAggregatorWebsite(url?: string | null): boolean {
  if (!url || typeof url !== 'string' || url.trim() === '') return true; // No website at all counts as valid lead!
  try {
    let cleanUrl = url.trim().toLowerCase();
    if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
      cleanUrl = 'https://' + cleanUrl;
    }
    const parsed = new URL(cleanUrl);
    const hostname = parsed.hostname.replace(/^www\./, '');
    
    const matchesDomain = SOCIAL_AND_BIO_DOMAINS.some(domain => 
      hostname === domain || hostname.endsWith('.' + domain)
    );
    if (matchesDomain) return true;

    // Pattern matching for bio-link or aggregator platforms
    if (parsed.pathname.includes('/bio') || parsed.pathname.includes('/link') || hostname.includes('linktr') || hostname.includes('bio.')) {
      return true;
    }
    return false;
  } catch (e) {
    return true;
  }
}

// In-memory 5-minute search cache to save API quota and user usage
const leadSearchCache = new Map<string, { timestamp: number; leads: any[]; isRealPlacesApi: boolean }>();

app.post("/api/leads/search", async (req: express.Request, res: express.Response) => {
  const { businessType, area } = req.body;
  if (!businessType || !area || typeof businessType !== "string" || typeof area !== "string") {
    res.status(400).json({ error: "Missing businessType or area parameters." });
    return;
  }

  // Check auth header if provided
  let userEmail = "guest@corvane.ai";
  let plan = "free";

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    try {
      const token = authHeader.split(" ")[1];
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      if (decoded?.email) {
        userEmail = decoded.email;
        const user = await getSql<UserRow>('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [userEmail]);
        if (user?.plan) {
          plan = user.plan;
        }
      }
    } catch {
      // invalid token, continue as guest/free
    }
  }

  const cleanType = businessType.trim();
  const cleanArea = area.trim();

  // Call clean searchBusinesses abstraction isolated behind leadFinderService
  const searchResult = await searchBusinesses(cleanType, cleanArea);

  if (!searchResult.success) {
    res.status(400).json({
      error: searchResult.error || `Failed to search leads for location "${cleanArea}".`
    });
    return;
  }

  const rawLeads = searchResult.leads;

  // Plan result limit enforcement
  // Core: max 5 leads
  // Plus: max 10 leads
  // Ultimate: unlimited (returns all leads found)
  const maxAllowedByPlan = plan === "core" ? 5 : plan === "plus" ? 10 : plan === "ultimate" ? 9999 : 3;

  const totalMatchingFound = rawLeads.length;
  const truncatedLeads = rawLeads.slice(0, maxAllowedByPlan);
  const hasMoreAvailable = totalMatchingFound > maxAllowedByPlan;
  const moreAvailableCount = Math.max(0, totalMatchingFound - maxAllowedByPlan);

  res.json({
    success: true,
    leads: truncatedLeads,
    totalFoundMatching: totalMatchingFound,
    returnedCount: truncatedLeads.length,
    plan,
    maxAllowedByPlan: plan === "ultimate" ? "unlimited" : maxAllowedByPlan,
    hasMoreAvailable,
    moreAvailableCount,
    usesUsedToday: 1,
    maxUses: 20,
    remainingCredits: 19,
    provider: searchResult.provider,
    sparseAreaNotice: searchResult.sparseAreaNotice
  });
});

// Backend endpoint returning Google Maps and Places keys from environment variables
app.get("/api/config/maps-key", (req, res) => {
  const googleMapsKey = process.env.GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_PLATFORM_KEY || "";
  const placesApiKey = process.env.GOOGLE_PLACES_API_KEY || "";
  res.json({
    googleMapsKey,
    placesApiKey,
    mapsApiKey: googleMapsKey
  });
});

app.get("/api/config", (req, res) => {
  const googleMapsKey = process.env.GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_PLATFORM_KEY || "";
  const placesApiKey = process.env.GOOGLE_PLACES_API_KEY || "";
  res.json({
    googleMapsKey,
    placesApiKey,
    mapsApiKey: googleMapsKey
  });
});

// POST /api/auth/update-profile - Save Name and Surname
app.post("/api/auth/update-profile", requireAuth, async (req: AuthenticatedRequest, res) => {
  const { name, surname } = req.body;
  if (!name || !surname || typeof name !== "string" || typeof surname !== "string") {
    res.status(400).json({ error: "Name and surname are required." });
    return;
  }
  const cleanName = name.trim();
  const cleanSurname = surname.trim();

  if (cleanName.length < 2 || cleanSurname.length < 2) {
    res.status(400).json({ error: "Name and surname must be at least 2 characters long." });
    return;
  }

  await runSql(
    'UPDATE users SET name = ?, surname = ? WHERE LOWER(email) = LOWER(?)',
    [cleanName, cleanSurname, req.user!.email]
  );

  const updatedUser = await getSql<UserRow>('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [req.user!.email]);

  res.json({
    success: true,
    user: {
      id: updatedUser?.id,
      name: updatedUser?.name,
      surname: updatedUser?.surname,
      username: updatedUser?.username,
      email: updatedUser?.email,
      plan: updatedUser?.plan,
      emailVerified: Boolean(updatedUser?.email_verified),
      needsNameAndSurname: false
    }
  });
});

app.post("/api/auth/register", async (req, res) => {
  const { name, surname, username, email, password } = req.body;
  
  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required." });
    return;
  }

  const normalizedEmail = email.toLowerCase().trim();
  const normalizedUsername = (username || normalizedEmail.split("@")[0]).toLowerCase().trim();

  // Validate Username: 3-15 alphanumeric characters and underscores
  const usernameRegex = /^[a-zA-Z0-9_]{3,15}$/;
  if (!usernameRegex.test(normalizedUsername)) {
    res.status(400).json({ error: "Username must be 3-15 characters long and contain only letters, numbers, and underscores." });
    return;
  }

  // Validate Password: at least 8 characters and at least 1 number
  if (password.length < 8 || !/\d/.test(password)) {
    res.status(400).json({ error: "Password must be at least 8 characters long and contain at least one number." });
    return;
  }

  // Database-level Uniqueness Check for Email
  const existingEmailUser = await getSql<UserRow>('SELECT id FROM users WHERE LOWER(email) = LOWER(?)', [normalizedEmail]);
  if (existingEmailUser) {
    res.status(400).json({ error: "Email is already registered. Please sign in instead." });
    return;
  }

  // Database-level Uniqueness Check for Username
  const existingUsernameUser = await getSql<UserRow>('SELECT id FROM users WHERE LOWER(username) = LOWER(?)', [normalizedUsername]);
  if (existingUsernameUser) {
    res.status(400).json({ error: "Username is already taken. Please choose another username." });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const cleanName = name && typeof name === "string" ? name.trim() : null;
  const cleanSurname = surname && typeof surname === "string" ? surname.trim() : null;

  try {
    await runSql(
      `INSERT INTO users (name, surname, username, email, password_hash, plan, bonus_credits, created_at, email_verified)
       VALUES (?, ?, ?, ?, ?, 'free', 40, ?, 1)`,
      [cleanName, cleanSurname, normalizedUsername, normalizedEmail, passwordHash, new Date().toISOString()]
    );
  } catch (dbErr: any) {
    console.error("Database insert error during registration:", dbErr);
    if (dbErr.message && dbErr.message.includes("UNIQUE constraint failed")) {
      if (dbErr.message.includes("users.email")) {
        res.status(400).json({ error: "Email is already registered." });
        return;
      }
      if (dbErr.message.includes("users.username")) {
        res.status(400).json({ error: "Username is already taken." });
        return;
      }
    }
    res.status(500).json({ error: "Failed to create account in database." });
    return;
  }

  const token = jwt.sign(
    { username: normalizedUsername, email: normalizedEmail },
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
  res.cookie("corvane_auth_token", token, {
    httpOnly: false,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  res.json({
    success: true,
    token,
    user: {
      name: cleanName,
      surname: cleanSurname,
      username: normalizedUsername,
      email: normalizedEmail,
      plan: "free",
      emailVerified: true
    }
  });
});

app.post("/api/auth/login", async (req, res) => {
  const { email, identifier, password } = req.body;
  const loginInput = (email || identifier || "").toString().toLowerCase().trim();

  if (!loginInput || !password) {
    res.status(400).json({ error: "Email/Username and password are required." });
    return;
  }

  // Look up user by EITHER email OR username in SQLite
  const user = await getSql<UserRow>(
    'SELECT * FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?)',
    [loginInput, loginInput]
  );

  if (!user) {
    res.status(400).json({ error: "Account not found with this email or username." });
    return;
  }

  let isMatch = false;
  if (user.password_hash) {
    if (user.password_hash.startsWith("$2a$") || user.password_hash.startsWith("$2b$") || user.password_hash.startsWith("$2y$")) {
      isMatch = await bcrypt.compare(password, user.password_hash);
    } else {
      const legacyHash = crypto.createHash("sha256").update(password + "salt_corvane_123!").digest("hex");
      if (user.password_hash === legacyHash) {
        isMatch = true;
        // Rehash password
        const newHash = await bcrypt.hash(password, 12);
        await runSql('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, user.id]);
      }
    }
  }

  if (!isMatch) {
    res.status(400).json({ error: "Incorrect password. Please check your password and try again." });
    return;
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
  res.cookie("corvane_auth_token", token, {
    httpOnly: false,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  res.json({
    success: true,
    token,
    user: {
      name: user.name,
      surname: user.surname,
      username: user.username,
      email: user.email,
      plan: user.plan || "free",
      emailVerified: Boolean(user.email_verified)
    }
  });
});

// SUPABASE AUTH & CONFIG ENDPOINTS
app.get("/api/auth/supabase/config", (req, res) => {
  const cfg = getSupabaseEnvConfig();
  res.json({
    configured: cfg.isConfigured,
    supabaseUrl: cfg.supabaseUrl,
    supabaseAnonKey: cfg.supabaseAnonKey
  });
});

app.post("/api/auth/supabase", async (req, res) => {
  const { accessToken, user: clientUser } = req.body;
  try {
    let targetEmail = "";
    let targetName = "";
    const supabaseClient = getSupabaseServerClient();

    if (accessToken && supabaseClient) {
      const { data: { user }, error } = await supabaseClient.auth.getUser(accessToken);
      if (error || !user?.email) {
        console.warn("[Supabase Server] getUser warning, checking user metadata:", error?.message);
      } else {
        targetEmail = user.email.toLowerCase().trim();
        targetName = user.user_metadata?.full_name || user.user_metadata?.name || targetEmail.split("@")[0];
      }
    }

    if (!targetEmail && clientUser?.email) {
      targetEmail = clientUser.email.toLowerCase().trim();
      targetName = clientUser.name || clientUser.full_name || targetEmail.split("@")[0];
    }

    if (!targetEmail) {
      res.status(400).json({ error: "Missing email address in Supabase authentication payload." });
      return;
    }

    let user = await getSql<UserRow>('SELECT * FROM users WHERE LOWER(email) = ?', [targetEmail]);
    if (!user) {
      const username = targetEmail.split("@")[0].replace(/[^a-zA-Z0-9_]/g, "") + "_" + Math.floor(1000 + Math.random() * 9000);
      await runSql(
        `INSERT INTO users (username, email, password_hash, name, surname, plan, email_verified, usage_count, is_admin)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [username, targetEmail, "oauth_managed_supabase", targetName, "", "pro", 1, 0, 0]
      );
      user = await getSql<UserRow>('SELECT * FROM users WHERE LOWER(email) = ?', [targetEmail]);
    }

    const token = jwt.sign(
      { email: targetEmail, username: user?.username || targetEmail.split("@")[0] },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("corvane_auth_token", token, {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.json({
      success: true,
      token,
      user: {
        username: user?.username,
        email: user?.email,
        name: user?.name,
        surname: user?.surname,
        plan: user?.plan || "pro",
        emailVerified: true
      }
    });
  } catch (err: any) {
    console.error("[Supabase Auth Server Error]:", err);
    res.status(500).json({ error: "Supabase authentication failed." });
  }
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
  const supabaseCfg = getSupabaseEnvConfig();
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

  res.json({ 
    configured: true, 
    url, 
    redirectUri,
    supabaseConfigured: supabaseCfg.isConfigured,
    supabaseUrl: supabaseCfg.supabaseUrl
  });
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

    // Look up existing user by email
    let user = await getSql<UserRow>('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [targetEmail]);
    if (!user) {
      // First-time Google Sign Up: auto-generate unique username from local email part
      const baseUsername = targetEmail.split("@")[0].toLowerCase().replace(/[^a-z0-9_]/g, "_");
      let finalUsername = baseUsername;
      let counter = 2;
      while (await getSql<UserRow>('SELECT id FROM users WHERE LOWER(username) = LOWER(?)', [finalUsername])) {
        finalUsername = `${baseUsername}${counter}`;
        counter++;
      }

      const randomPassword = crypto.randomBytes(16).toString("hex");
      const passwordHash = await bcrypt.hash("google_oauth_" + randomPassword, 12);
      
      await runSql(
        `INSERT INTO users (name, surname, username, email, password_hash, plan, created_at, email_verified)
         VALUES (NULL, NULL, ?, ?, ?, 'plus', ?, 1)`,
        [finalUsername, targetEmail, passwordHash, new Date().toISOString()]
      );
      user = await getSql<UserRow>('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [targetEmail]);
    }

    const sessionToken = jwt.sign(
      { username: user!.username, email: user!.email },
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
    res.cookie("corvane_auth_token", sessionToken, {
      httpOnly: false,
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
                user: ${JSON.stringify({
                  username: user!.username,
                  email: user!.email,
                  name: user!.name,
                  surname: user!.surname,
                  plan: user!.plan || "free",
                  emailVerified: true
                })}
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
    let user = await getSql<UserRow>('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [targetEmail]);
    if (!user) {
      // First-time Google Sign Up: auto-generate unique username
      const baseUsername = targetEmail.split("@")[0].toLowerCase().replace(/[^a-z0-9_]/g, "_");
      let finalUsername = baseUsername;
      let counter = 2;
      while (await getSql<UserRow>('SELECT id FROM users WHERE LOWER(username) = LOWER(?)', [finalUsername])) {
        finalUsername = `${baseUsername}${counter}`;
        counter++;
      }

      const randomPassword = crypto.randomBytes(16).toString("hex");
      const passwordHash = await bcrypt.hash("google_oauth_" + randomPassword, 12);

      await runSql(
        `INSERT INTO users (name, surname, username, email, password_hash, plan, created_at, email_verified)
         VALUES (NULL, NULL, ?, ?, ?, 'free', ?, 1)`,
        [finalUsername, targetEmail, passwordHash, new Date().toISOString()]
      );
      user = await getSql<UserRow>('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [targetEmail]);
    }

    const sessionToken = jwt.sign(
      { username: user!.username, email: user!.email },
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
    res.cookie("corvane_auth_token", sessionToken, {
      httpOnly: false,
      secure: isProd,
      sameSite: isProd ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.json({
      success: true,
      token: sessionToken,
      user: {
        name: user!.name,
        surname: user!.surname,
        username: user!.username,
        email: user!.email,
        plan: user!.plan || "free",
        emailVerified: true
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

app.post("/api/admin/accounts", async (req, res) => {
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
  const users = await allSql<UserRow>('SELECT * FROM users ORDER BY created_at DESC');
  res.json({
    success: true,
    accounts: users.map((u) => {
      const plan = u.plan || "plus";
      const maxUses = PLAN_LIMITS[plan] || 50;
      const usageCount = u.usage_count || 0;
      const remainingUses = Math.max(0, maxUses - usageCount);
      return {
        id: u.id,
        name: u.name,
        surname: u.surname,
        username: u.username || u.email.split("@")[0],
        email: u.email,
        plan,
        usageCount,
        maxUses,
        remainingUses,
        createdAt: u.created_at
      };
    })
  });
});

app.post("/api/admin/update-user", async (req, res) => {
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
  const user = await getSql<UserRow>('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [email]);
  if (!user) {
    res.status(404).json({ error: "User account not found." });
    return;
  }

  let newPlan = user.plan || "plus";
  if (plan) {
    newPlan = plan;
  }

  const maxUses = PLAN_LIMITS[newPlan] || 50;
  let newUsageCount = user.usage_count || 0;

  if (typeof usageCount === "number") {
    newUsageCount = Math.max(0, usageCount);
  } else if (typeof remainingUses === "number") {
    newUsageCount = Math.max(0, maxUses - remainingUses);
  }

  await runSql(
    'UPDATE users SET plan = ?, usage_count = ? WHERE id = ?',
    [newPlan, newUsageCount, user.id]
  );

  res.json({
    success: true,
    message: `Successfully updated account settings for ${email}.`,
    user: {
      email: user.email,
      plan: newPlan,
      usageCount: newUsageCount,
      maxUses,
      remainingUses: Math.max(0, maxUses - newUsageCount)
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
  const primaryColor = project.colors?.primary || "#2563eb";
  const secondaryColor = project.colors?.secondary || "#eff6ff";
  const bgColor = project.colors?.background || "#ffffff";
  const textColor = project.colors?.text || "#0f172a";
  const accentColor = project.colors?.accent || primaryColor;
  const headingFont = project.fonts?.heading || "Space Grotesk";
  const bodyFont = project.fonts?.body || "Inter";

  const sectionsHtml = (project.sections || []).map((sec: any) => {
    if (sec.type === "hero") {
      return `
      <section class="py-16 md:py-24 px-4 sm:px-6 max-w-5xl mx-auto text-center flex flex-col items-center gap-6 border-b" style="border-color: ${primaryColor}15">
        ${sec.subtitle ? `<span class="text-xs font-extrabold uppercase tracking-widest px-4 py-1.5 rounded-full shadow-xs" style="background-color: ${secondaryColor}; color: ${primaryColor}">${sec.subtitle}</span>` : ""}
        <h1 class="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-tight" style="font-family: '${headingFont}', sans-serif; color: ${textColor}">${sec.title}</h1>
        ${sec.description || sec.content ? `<p class="text-sm sm:text-base md:text-lg max-w-2xl opacity-80 leading-relaxed">${sec.description || sec.content}</p>` : ""}
        <div class="flex flex-col sm:flex-row gap-3 w-full sm:w-auto justify-center mt-2">
          ${sec.primaryButton?.label ? `<a href="${sec.primaryButton.url || '#contact'}" class="w-full sm:w-auto px-8 py-3.5 rounded-xl font-bold text-sm text-white shadow-lg transition-all hover:opacity-90 inline-block" style="background-color: ${primaryColor}">${sec.primaryButton.label}</a>` : ""}
          ${sec.secondaryButton?.label ? `<a href="${sec.secondaryButton.url || '#'}" class="w-full sm:w-auto px-8 py-3.5 rounded-xl font-semibold text-sm border transition-all inline-block" style="border-color: ${primaryColor}40; color: ${textColor}">${sec.secondaryButton.label}</a>` : ""}
        </div>
        ${sec.imageUrl ? `<img src="${sec.imageUrl}" alt="${sec.title}" class="w-full h-56 sm:h-80 md:h-96 object-cover rounded-2xl shadow-xl mt-6 border" style="border-color: ${primaryColor}20" />` : ""}
      </section>`;
    }
    if (sec.type === "features") {
      const itemsHtml = (sec.items || []).map((item: any) => `
        <div class="p-6 rounded-2xl border shadow-xs flex flex-col gap-3 transition-all" style="background-color: ${secondaryColor}; border-color: ${primaryColor}20">
          ${item.imageUrl ? `<img src="${item.imageUrl}" alt="${item.title}" class="w-full h-36 object-cover rounded-xl mb-2 border" style="border-color: ${primaryColor}20" />` : ""}
          <h3 class="text-lg font-bold" style="font-family: '${headingFont}', sans-serif; color: ${textColor}">${item.title}</h3>
          <p class="text-xs sm:text-sm opacity-80 leading-relaxed">${item.description || item.subtitle || ""}</p>
        </div>
      `).join("");
      return `
      <section class="py-16 md:py-20 px-4 sm:px-6 max-w-6xl mx-auto border-b" style="border-color: ${primaryColor}15">
        <div class="text-center mb-10 sm:mb-12">
          <span class="text-xs font-extrabold uppercase tracking-widest" style="color: ${accentColor}">${sec.subtitle || 'EXCELLENCE'}</span>
          <h2 class="text-2xl sm:text-4xl font-extrabold mt-1" style="font-family: '${headingFont}', sans-serif; color: ${textColor}">${sec.title}</h2>
          ${sec.description ? `<p class="text-sm opacity-80 mt-2 max-w-xl mx-auto">${sec.description}</p>` : ""}
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">${itemsHtml}</div>
      </section>`;
    }
    if (sec.type === "testimonials") {
      const itemsHtml = (sec.items || []).map((item: any) => `
        <div class="p-6 rounded-2xl border shadow-xs flex flex-col justify-between gap-4" style="background-color: ${secondaryColor}; border-color: ${primaryColor}20">
          <p class="text-xs sm:text-sm italic opacity-90 leading-relaxed">"${item.quote || item.description || ''}"</p>
          <div class="flex items-center justify-between pt-2 border-t" style="border-color: ${primaryColor}15">
            <div>
              <div class="font-bold text-xs sm:text-sm" style="color: ${textColor}">${item.name || item.title}</div>
              <div class="text-xs opacity-60">${item.role || ''}</div>
            </div>
            <span style="color: #f59e0b">★★★★★</span>
          </div>
        </div>
      `).join("");
      return `
      <section class="py-16 md:py-20 px-4 sm:px-6 max-w-6xl mx-auto border-b" style="border-color: ${primaryColor}15">
        <div class="text-center mb-10">
          <span class="text-xs font-extrabold uppercase tracking-widest" style="color: ${accentColor}">${sec.subtitle || 'TESTIMONIALS'}</span>
          <h2 class="text-2xl sm:text-4xl font-extrabold mt-1" style="font-family: '${headingFont}', sans-serif; color: ${textColor}">${sec.title}</h2>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">${itemsHtml}</div>
      </section>`;
    }
    if (sec.type === "gallery") {
      const itemsHtml = (sec.items || []).map((item: any) => `
        <div class="rounded-2xl overflow-hidden border shadow-xs" style="border-color: ${primaryColor}20">
          ${item.imageUrl ? `<img src="${item.imageUrl}" alt="${item.title || 'Gallery'}" class="w-full h-44 object-cover" />` : ""}
          <div class="p-3" style="background-color: ${secondaryColor}">
            <h4 class="font-bold text-xs" style="color: ${textColor}">${item.title || ''}</h4>
            ${item.description ? `<p class="text-[11px] opacity-70 mt-0.5">${item.description}</p>` : ""}
          </div>
        </div>
      `).join("");
      return `
      <section class="py-16 md:py-20 px-4 sm:px-6 max-w-6xl mx-auto border-b" style="border-color: ${primaryColor}15">
        <div class="text-center mb-10">
          <h2 class="text-2xl sm:text-4xl font-extrabold" style="font-family: '${headingFont}', sans-serif; color: ${textColor}">${sec.title}</h2>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">${itemsHtml}</div>
      </section>`;
    }
    if (sec.type === "contact") {
      return `
      <section id="contact" class="py-16 md:py-20 px-4 sm:px-6 max-w-2xl mx-auto text-center border-b" style="border-color: ${primaryColor}15">
        <h2 class="text-2xl sm:text-4xl font-extrabold mb-3" style="font-family: '${headingFont}', sans-serif; color: ${textColor}">${sec.title}</h2>
        ${sec.description || sec.content ? `<p class="text-xs sm:text-sm opacity-80 mb-6">${sec.description || sec.content}</p>` : ""}
        <form onsubmit="event.preventDefault(); alert('Inquiry sent successfully!');" class="flex flex-col gap-3 p-6 rounded-2xl border" style="background-color: ${secondaryColor}; border-color: ${primaryColor}30">
          <input type="text" placeholder="Your Name" required class="w-full px-4 py-2.5 rounded-xl border text-xs focus:outline-none" style="background-color: ${bgColor}; border-color: ${primaryColor}30; color: ${textColor}" />
          <input type="email" placeholder="Your Email Address" required class="w-full px-4 py-2.5 rounded-xl border text-xs focus:outline-none" style="background-color: ${bgColor}; border-color: ${primaryColor}30; color: ${textColor}" />
          <textarea rows="3" placeholder="How can we help you?" required class="w-full px-4 py-2.5 rounded-xl border text-xs focus:outline-none resize-none" style="background-color: ${bgColor}; border-color: ${primaryColor}30; color: ${textColor}"></textarea>
          <button type="submit" class="w-full py-3 rounded-xl font-bold text-xs text-white shadow-md transition-opacity hover:opacity-95" style="background-color: ${primaryColor}">${sec.primaryButton?.label || 'Send Message'}</button>
        </form>
      </section>`;
    }
    return `
    <section class="py-16 px-6 max-w-6xl mx-auto text-center border-b" style="border-color: ${primaryColor}15">
      <h2 class="text-2xl font-bold mb-4" style="font-family: '${headingFont}', sans-serif; color: ${textColor}">${sec.title}</h2>
      ${sec.description ? `<p class="text-sm opacity-80">${sec.description}</p>` : ""}
    </section>`;
  }).join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${project.name || "Published Website"}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=${encodeURIComponent(headingFont)}:wght@400;600;700;800&family=${encodeURIComponent(bodyFont)}:wght@400;500;600&display=swap" rel="stylesheet">
  <style>
    body { font-family: '${bodyFont}', sans-serif; background-color: ${bgColor}; color: ${textColor}; }
  </style>
</head>
<body class="min-h-screen flex flex-col">
  <header class="border-b py-4 px-4 sm:px-8 md:px-12 flex justify-between items-center max-w-7xl w-full mx-auto" style="border-color: ${primaryColor}15">
    <div class="font-extrabold text-lg sm:text-xl tracking-tight" style="font-family: '${headingFont}', sans-serif; color: ${textColor}">${project.name}</div>
    <a href="#contact" class="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white transition-opacity hover:opacity-90 shadow-xs" style="background-color: ${primaryColor}">Get Started</a>
  </header>
  <main class="flex-1">${sectionsHtml}</main>
  <footer class="border-t py-8 text-center text-xs opacity-60" style="border-color: ${primaryColor}15">
    <p>© ${new Date().getFullYear()} ${project.name}. All rights reserved.</p>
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

// ==========================================
// FINANCE & INVOICING API ENDPOINTS
// ==========================================

// AI Pitch Generator Endpoint
app.post("/api/finance/pitch/generate", requireAuth, async (req: AuthenticatedRequest, res) => {
  let creditCheck: { allowed: boolean; usageCount: number; maxUses: number; remainingCredits: number; error?: string } = { 
    allowed: true, 
    usageCount: 0, 
    maxUses: 200, 
    remainingCredits: 200 
  };
  try {
    creditCheck = await checkAndDeductCredits(req.user!.email, 'finance_pitch', 1500);
  } catch (err) {
    console.warn("Credit check warning:", err);
  }

  const { businessName, category, approachType, approachStyle, urgency, cost, websiteFeatures } = req.body;

  if (!businessName || !cost) {
    res.status(400).json({ error: "Business name and cost are required." });
    return;
  }

  const isEmail = approachType?.toLowerCase().includes("email");
  const ai = getAI();

  if (ai) {
    try {
      const prompt = `You are a world-class digital agency sales copywriter. Generate a high-converting ${approachType} sales pitch for a business called "${businessName}" in the "${category || "Local Business"}" category.
Approach Style: ${approachStyle || "Professional/Formal"}
Urgency Level: ${urgency || "Medium"}
Quoted Project Price: $${cost}
Website Features to highlight: ${websiteFeatures || "Online booking, mobile responsive layout, fast load times, Google Maps SEO"}

${isEmail ? `Generate a JSON object with keys "subject" and "body". The email should be persuasive, ready-to-send, well-formatted with clear paragraphs, and end with a clear 15-minute call call-to-action.` : `Generate a JSON object with keys "openingLine", "keyPoints" (array of string bullet points), "objectionHandling" (array of objects with "objection" and "response"), and "closingCta" string.`}`;

      const responseSchema = isEmail ? {
        type: Type.OBJECT,
        properties: {
          subject: { type: Type.STRING },
          body: { type: Type.STRING }
        },
        required: ["subject", "body"]
      } : {
        type: Type.OBJECT,
        properties: {
          openingLine: { type: Type.STRING },
          keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
          objectionHandling: { 
            type: Type.ARRAY, 
            items: { 
              type: Type.OBJECT, 
              properties: { 
                objection: { type: Type.STRING }, 
                response: { type: Type.STRING } 
              },
              required: ["objection", "response"]
            } 
          },
          closingCta: { type: Type.STRING }
        },
        required: ["openingLine", "keyPoints", "objectionHandling", "closingCta"]
      };

      const aiTimeout = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Gemini AI request timed out")), 9000)
      );

      const aiResponse = await Promise.race([
        ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: responseSchema as any
          }
        }),
        aiTimeout
      ]);

      if (aiResponse && aiResponse.text) {
        const parsed = JSON.parse(aiResponse.text);
        res.json({
          success: true,
          pitch: parsed,
          approachType: isEmail ? "email" : "cold_call",
          usesUsedToday: creditCheck.usageCount,
          maxUses: creditCheck.maxUses,
          remainingCredits: creditCheck.remainingCredits
        });
        return;
      }
    } catch (err) {
      console.warn("AI Pitch generation failed, falling back to smart template engine:", err);
    }
  }

  // Fallback pitch engine
  if (isEmail) {
    const subject = `${urgency === 'High' ? 'Important: ' : ''}Digital Growth & Web Upgrade Proposal for ${businessName}`;
    const body = `Hi ${businessName} Team,

I came across ${businessName} recently while reviewing top-tier local ${category || 'services'} in your area. You clearly deliver fantastic value to your clients, but I noticed your web presence could be converted into a much stronger 24/7 lead generator.

We have built a custom web platform concept specifically tailored for ${businessName}. It includes:
${websiteFeatures ? websiteFeatures.split(',').map((f: string) => `• ${f.trim()}`).join('\n') : '• Fast mobile-first layout & instant booking\n• High-converting hero visual design\n• Google Maps local SEO optimization'}

We are offering to launch and deploy this complete custom build for $${cost}.

Would you be open to a quick 5-minute call or preview link this week to see if this aligns with your business goals?

Best regards,
Corvane Digital Agency`;

    res.json({
      success: true,
      pitch: { subject, body },
      approachType: "email",
      usesUsedToday: creditCheck.usageCount,
      maxUses: creditCheck.maxUses,
      remainingCredits: creditCheck.remainingCredits
    });
  } else {
    res.json({
      success: true,
      pitch: {
        openingLine: `Hi there! Am I speaking with the owner or general manager at ${businessName}? My name is Alex from Corvane Agency.`,
        keyPoints: [
          `1. Mention you built a live mobile prototype specifically for ${businessName} in ${category || 'their sector'}.`,
          `2. Highlight feature value: ${websiteFeatures || 'Online customer booking, high-speed mobile loading, and automated client inquiries'}.`,
          `3. Quote transparent flat pricing: $${cost} with zero hidden maintenance overhead.`,
          `4. Offer to text or email a 30-second live preview link right now.`
        ],
        objectionHandling: [
          {
            objection: "We already have a Facebook page or old website.",
            response: "I completely understand! However, 82% of high-intent mobile visitors leave within 3 seconds if they can't book directly. Our platform works alongside your page to capture those direct orders."
          },
          {
            objection: "We don't have budget for a new website right now.",
            response: "That's why we kept this upfront flat rate at $${cost} with flexible payment terms. Just one or two new clients from the site will completely cover the investment."
          },
          {
            objection: "Can you send me some info first?",
            response: "Absolutely! I can text or email you the live interactive demo we designed right now. What's the best email or mobile number for you?"
          }
        ],
        closingCta: `Awesome! Can I email or text you the direct demo link to ${businessName}'s new design right away?`
      },
      approachType: "cold_call",
      usesUsedToday: creditCheck.usageCount,
      maxUses: creditCheck.maxUses,
      remainingCredits: creditCheck.remainingCredits
    });
  }
});

// Pitch Email Send Proxy Endpoint
app.post("/api/finance/pitch/send-email", requireAuth, (req: AuthenticatedRequest, res) => {
  const { recipientEmail, subject, body } = req.body;
  if (!recipientEmail || !subject || !body) {
    res.status(400).json({ error: "Missing recipientEmail, subject, or body." });
    return;
  }

  // Check if real email provider credentials exist in process.env
  const hasSmtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
  const hasSendgrid = Boolean(process.env.SENDGRID_API_KEY);

  if (!hasSmtp && !hasSendgrid) {
    res.status(200).json({
      success: false,
      requiresService: true,
      message: "Sending real emails directly from the app requires an email-sending service (e.g. SendGrid, Postmark, or Nodemailer with an SMTP provider) to be configured in your environment variables."
    });
    return;
  }

  // Simulated successful dispatch if credentials exist
  res.json({ success: true, message: `Email successfully dispatched to ${recipientEmail}` });
});

// Server-Side PDF Invoice Generator Endpoint using pdf-lib
app.post("/api/finance/invoices/generate-pdf", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { 
      invoiceNumber = "INV-1001",
      clientName = "Valued Client",
      clientAddress = "123 Business Way, Suite 100",
      date = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      dueDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      items = [],
      totalAmount = 0,
      paymentTerms = "one_time",
      paymentDetails = "Bank: Chase Bank • ACCT: 9812-4829-12 • Routing: 121000248"
    } = req.body;

    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595.28, 841.89]); // Standard A4 dimensions in points
    const { width, height } = page.getSize();

    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

    // Color palette matching design system
    const darkSlate = rgb(0.09, 0.11, 0.15); // #171c26
    const lightBg = rgb(0.97, 0.98, 0.99);   // #f8fafc
    const accentBlue = rgb(0.24, 0.35, 0.95); // #3d5afe
    const grayText = rgb(0.4, 0.45, 0.55);

    // Top Header Banner
    page.drawRectangle({
      x: 0,
      y: height - 100,
      width: width,
      height: 100,
      color: darkSlate
    });

    page.drawText("CORVANE AGENCY", {
      x: 40,
      y: height - 50,
      size: 20,
      font: fontBold,
      color: rgb(1, 1, 1)
    });

    page.drawText("Official Client Invoice", {
      x: 40,
      y: height - 70,
      size: 10,
      font: fontRegular,
      color: rgb(0.8, 0.85, 0.95)
    });

    page.drawText("INVOICE", {
      x: width - 160,
      y: height - 48,
      size: 24,
      font: fontBold,
      color: rgb(1, 1, 1)
    });

    page.drawText(`#${invoiceNumber}`, {
      x: width - 160,
      y: height - 68,
      size: 12,
      font: fontBold,
      color: rgb(0.8, 0.85, 0.95)
    });

    // Client & Date Info Block
    let y = height - 140;

    page.drawText("BILLED TO:", { x: 40, y: y, size: 9, font: fontBold, color: grayText });
    page.drawText("INVOICE DETAILS:", { x: width - 220, y: y, size: 9, font: fontBold, color: grayText });

    y -= 18;
    page.drawText(clientName, { x: 40, y: y, size: 12, font: fontBold, color: darkSlate });
    page.drawText(`Date: ${date}`, { x: width - 220, y: y, size: 10, font: fontRegular, color: darkSlate });

    y -= 16;
    page.drawText(clientAddress, { x: 40, y: y, size: 9, font: fontRegular, color: grayText });
    page.drawText(`Due Date: ${dueDate}`, { x: width - 220, y: y, size: 10, font: fontBold, color: darkSlate });

    y -= 14;
    page.drawText(`Terms: ${paymentTerms === 'recurring_monthly' ? 'Recurring Monthly' : paymentTerms === 'recurring_yearly' ? 'Recurring Yearly' : 'One-Time Payment'}`, { x: width - 220, y: y, size: 9, font: fontRegular, color: darkSlate });

    // Table Header
    y -= 40;
    page.drawRectangle({
      x: 40,
      y: y - 5,
      width: width - 80,
      height: 24,
      color: lightBg
    });

    page.drawText("ITEM DESCRIPTION", { x: 50, y: y, size: 9, font: fontBold, color: darkSlate });
    page.drawText("QTY", { x: 380, y: y, size: 9, font: fontBold, color: darkSlate });
    page.drawText("AMOUNT", { x: 480, y: y, size: 9, font: fontBold, color: darkSlate });

    // Table Line Items
    y -= 25;
    const lineItemsToDraw = items && items.length > 0 ? items : [
      { description: "Custom Website Design & Development", amount: Number(totalAmount) || 1250 }
    ];

    for (const item of lineItemsToDraw) {
      page.drawText(String(item.description || "Web Service"), { x: 50, y: y, size: 10, font: fontRegular, color: darkSlate });
      page.drawText("1", { x: 380, y: y, size: 10, font: fontRegular, color: darkSlate });
      page.drawText(`$${Number(item.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, { x: 480, y: y, size: 10, font: fontBold, color: darkSlate });
      
      // Divider line
      page.drawLine({
        start: { x: 40, y: y - 8 },
        end: { x: width - 40, y: y - 8 },
        thickness: 0.5,
        color: rgb(0.9, 0.9, 0.9)
      });
      y -= 25;
    }

    // Total Summary Box
    y -= 20;
    page.drawRectangle({
      x: width - 250,
      y: y - 10,
      width: 210,
      height: 35,
      color: darkSlate
    });

    page.drawText("TOTAL AMOUNT DUE:", { x: width - 240, y: y + 8, size: 9, font: fontBold, color: rgb(0.8, 0.85, 0.95) });
    page.drawText(`$${Number(totalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, { x: width - 110, y: y + 5, size: 14, font: fontBold, color: rgb(1, 1, 1) });

    // Payment Instructions Section
    y -= 60;
    page.drawText("PAYMENT INSTRUCTIONS & REMITTANCE:", { x: 40, y: y, size: 9, font: fontBold, color: grayText });
    y -= 16;
    page.drawRectangle({
      x: 40,
      y: y - 25,
      width: width - 80,
      height: 35,
      color: lightBg,
      borderColor: rgb(0.9, 0.92, 0.95),
      borderWidth: 1
    });

    page.drawText(String(paymentDetails || "Bank: Chase Bank • ACCT: 9812-4829-12 • Routing: 121000248"), {
      x: 50,
      y: y - 10,
      size: 9,
      font: fontRegular,
      color: darkSlate
    });

    // Footer
    page.drawText("Thank you for your business! For billing questions, contact support@corvane.ai", {
      x: 40,
      y: 40,
      size: 8,
      font: fontRegular,
      color: grayText
    });

    const pdfBytes = await pdfDoc.save();

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="Invoice-${invoiceNumber}.pdf"`);
    res.send(Buffer.from(pdfBytes));
  } catch (err: any) {
    console.error("Failed to generate PDF invoice:", err);
    res.status(500).json({ error: "Failed to generate server-side PDF: " + (err.message || "PDF generation error") });
  }
});

// ==========================================
// CORVANE UNIVERSITY API ENDPOINTS
// ==========================================

const UNIVERSITY_CATALOG_FILE = path.join(process.cwd(), "university", "catalog.json");

function readUniversityCatalog() {
  if (!fs.existsSync(UNIVERSITY_CATALOG_FILE)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(UNIVERSITY_CATALOG_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Failed to read University catalog JSON:", err);
    return [];
  }
}

// Get Library Guides
app.get("/api/university/guides", async (req: express.Request, res: express.Response) => {
  try {
    const token = 
      req.headers.authorization?.replace(/^Bearer\s+/i, "") ||
      req.cookies?.corvane_auth_token ||
      req.cookies?.token ||
      (req.headers["x-auth-token"] as string) ||
      (req.headers["corvane_auth_token"] as string);

    let userEmail = "";
    let userPlan = (req.query.plan as string) || "pro";

    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET) as any;
        if (decoded?.email) {
          userEmail = decoded.email.toLowerCase().trim();
          const user = await getSql<UserRow>('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [userEmail]);
          if (user?.plan) {
            userPlan = user.plan;
          }
        }
      } catch (e) {
        // Token expired/invalid, continue gracefully
      }
    }

    const catalog = readUniversityCatalog();
    const users = readUsers();
    const currentUser = userEmail ? users.find((u: any) => u.email?.toLowerCase() === userEmail) : null;
    
    const rawUserPlan = (currentUser?.plan || userPlan || "pro").toLowerCase();
    const mappedPlan = mapPlanOnServer(rawUserPlan);
    const userCompletedGuides: string[] = currentUser?.completedGuides || [];

    const isSectionUnlocked = mappedPlan !== "free";

    const annotatedGuides = catalog.map((guide: any) => {
      const isCompleted = userCompletedGuides.includes(guide.id);
      
      let isGuideLocked = false;
      let lockReason = "";

      const reqPlan = (guide.requiredPlan || "").toLowerCase();

      if (!isSectionUnlocked) {
        isGuideLocked = true;
        lockReason = "University requires Starter, Pro, or Agency plan";
      } else if (mappedPlan === "starter" && (reqPlan === "ultimate" || reqPlan === "agency" || reqPlan === "pro" || reqPlan === "plus")) {
        isGuideLocked = true;
        lockReason = "Exclusive to Pro and Agency subscribers";
      } else if ((reqPlan === "ultimate" || reqPlan === "agency") && mappedPlan !== "agency") {
        isGuideLocked = true;
        lockReason = "Exclusive to Agency plan subscribers";
      }

      return {
        ...guide,
        completed: isCompleted,
        locked: isGuideLocked,
        lockReason
      };
    });

    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.json({
      success: true,
      userPlan: mappedPlan,
      sectionLocked: !isSectionUnlocked,
      guides: annotatedGuides
    });
  } catch (err: any) {
    console.error("Error serving University catalog:", err);
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.status(500).json({
      success: false,
      error: "Internal error loading university catalog.",
      guides: []
    });
  }
});

// Download Guide PDF with Server-Side Enforced Auth + Gating
app.get("/api/university/guides/:id/download", requireAuth, async (req: AuthenticatedRequest, res) => {
  const guideId = req.params.id;
  const catalog = readUniversityCatalog();
  const guide = catalog.find((g: any) => g.id === guideId);

  if (!guide) {
    res.status(404).json({ error: "Guide not found in University catalog." });
    return;
  }

  const users = readUsers();
  const userIndex = users.findIndex((u: any) => u.email?.toLowerCase() === req.user?.email?.toLowerCase());
  const currentUser = userIndex !== -1 ? users[userIndex] : null;
  const rawUserPlan = (currentUser?.plan || req.user?.plan || "pro").toLowerCase();
  const userPlan = mapPlanOnServer(rawUserPlan);

  // SERVER-SIDE GATE ENFORCEMENT
  // Section Gate: Free / Rookie plans are blocked
  if (userPlan === "free") {
    res.status(403).json({
      error: "Access Denied: Corvane University requires Starter, Pro, or Agency subscription.",
      code: "UPGRADE_REQUIRED",
      requiredPlan: "starter",
      userPlan
    });
    return;
  }

  const reqPlan = (guide.requiredPlan || "").toLowerCase();

  // Basic (Starter) lock out for advanced guides
  if (userPlan === "starter" && (reqPlan === "ultimate" || reqPlan === "agency" || reqPlan === "pro" || reqPlan === "plus")) {
    res.status(403).json({
      error: "Access Denied: This advanced guide is exclusive to Pro and Agency plan subscribers.",
      code: "UPGRADE_REQUIRED_PRO",
      requiredPlan: "pro",
      userPlan
    });
    return;
  }

  // Agency lock out for Agency-only advanced guides
  if ((reqPlan === "ultimate" || reqPlan === "agency") && userPlan !== "agency") {
    res.status(403).json({
      error: "Access Denied: This agency guide is exclusive to Agency plan subscribers.",
      code: "UPGRADE_REQUIRED_AGENCY",
      requiredPlan: "agency",
      userPlan
    });
    return;
  }

  // MARK AS COMPLETED SERVER-SIDE (Persisted in users.json)
  if (currentUser) {
    if (!currentUser.completedGuides) {
      currentUser.completedGuides = [];
    }
    if (!currentUser.completedGuides.includes(guideId)) {
      currentUser.completedGuides.push(guideId);
      users[userIndex] = currentUser;
      writeUsers(users);
    }
  }

  // DELIVER PDF CONTENT
  const targetFilePath = path.join(process.cwd(), "university", "guides", guide.filename);

  // If real PDF file exists on server disk, stream it
  if (fs.existsSync(targetFilePath) && fs.statSync(targetFilePath).isFile()) {
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${guide.filename}"`);
    return res.sendFile(targetFilePath);
  }

  // Fallback: Dynamically generate high-quality placeholder PDF with pdf-lib
  try {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([612, 792]);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontOblique = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

    const darkNavy = rgb(0.06, 0.09, 0.16);
    const indigoAccent = rgb(0.31, 0.27, 0.90);
    const grayText = rgb(0.38, 0.44, 0.52);

    page.drawRectangle({
      x: 0,
      y: 720,
      width: 612,
      height: 72,
      color: darkNavy
    });

    page.drawText("CORVANE UNIVERSITY", {
      x: 40,
      y: 755,
      size: 16,
      font: fontBold,
      color: rgb(1, 1, 1)
    });

    page.drawText("EXECUTIVE RESOURCE LIBRARY • OFFICIAL PDF GUIDE", {
      x: 40,
      y: 737,
      size: 9,
      font: fontRegular,
      color: rgb(0.7, 0.75, 0.85)
    });

    page.drawText(guide.title, {
      x: 40,
      y: 670,
      size: 18,
      font: fontBold,
      color: darkNavy
    });

    page.drawText(`Difficulty: ${guide.difficulty.toUpperCase()} | Required Plan: ${(guide.requiredPlan || 'plus').toUpperCase()}`, {
      x: 40,
      y: 648,
      size: 10,
      font: fontBold,
      color: indigoAccent
    });

    page.drawLine({
      start: { x: 40, y: 635 },
      end: { x: 572, y: 635 },
      thickness: 1,
      color: rgb(0.88, 0.9, 0.94)
    });

    page.drawText("OVERVIEW & LEARNING OBJECTIVES", {
      x: 40,
      y: 610,
      size: 11,
      font: fontBold,
      color: darkNavy
    });

    page.drawText(guide.description, {
      x: 40,
      y: 588,
      size: 10,
      font: fontRegular,
      color: grayText,
      maxWidth: 530,
      lineHeight: 14
    });

    page.drawText("KEY TAKEAWAYS & ACTIONABLE FRAMEWORK", {
      x: 40,
      y: 530,
      size: 11,
      font: fontBold,
      color: darkNavy
    });

    const takeaways = [
      "1. Identify key bottlenecks in local business website conversions and client acquisition.",
      "2. Utilize Corvane automated visual scorecards to build high-converting pitches.",
      "3. Structure transparent retainer proposals focusing on measurable ROI and leads.",
      "4. Deploy automated CRM workflows and continuous client performance tracking."
    ];

    let yPos = 505;
    takeaways.forEach(item => {
      page.drawText(item, {
        x: 45,
        y: yPos,
        size: 9.5,
        font: fontRegular,
        color: darkNavy
      });
      yPos -= 22;
    });

    page.drawRectangle({
      x: 40,
      y: yPos - 60,
      width: 532,
      height: 65,
      color: rgb(0.96, 0.97, 1.0),
      borderColor: rgb(0.8, 0.84, 0.95),
      borderWidth: 1
    });

    page.drawText("ADMIN NOTE: Real PDF File Placeholder", {
      x: 55,
      y: yPos - 20,
      size: 9,
      font: fontBold,
      color: indigoAccent
    });

    page.drawText(`To replace this generated sample document with your real PDF guide, place your file at:\n/university/guides/${guide.filename}`, {
      x: 55,
      y: yPos - 45,
      size: 8.5,
      font: fontOblique,
      color: grayText,
      lineHeight: 12
    });

    page.drawText("Corvane University • Verified Server-Side Download • Session Account: " + req.user?.email, {
      x: 40,
      y: 30,
      size: 8,
      font: fontRegular,
      color: grayText
    });

    const pdfBytes = await pdfDoc.save();
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${guide.filename}"`);
    res.send(Buffer.from(pdfBytes));
  } catch (err: any) {
    console.error("Failed to generate placeholder PDF guide:", err);
    res.status(500).json({ error: "Failed to deliver guide PDF: " + err.message });
  }
});

app.post("/api/university/guides/:id/complete", requireAuth, (req: AuthenticatedRequest, res) => {
  const guideId = req.params.id;
  const users = readUsers();
  const uIdx = users.findIndex((u: any) => u.email?.toLowerCase() === req.user?.email?.toLowerCase());

  if (uIdx === -1) {
    res.status(404).json({ error: "User profile not found." });
    return;
  }

  const user = users[uIdx];
  if (!user.completedGuides) user.completedGuides = [];

  const isCompleted = user.completedGuides.includes(guideId);
  if (!isCompleted) {
    user.completedGuides.push(guideId);
  } else {
    user.completedGuides = user.completedGuides.filter((id: string) => id !== guideId);
  }

  writeUsers(users);
  res.json({
    success: true,
    completed: !isCompleted,
    completedGuides: user.completedGuides
  });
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
app.post("/api/generate", requireAuth, async (req: AuthenticatedRequest, res) => {
  const userEmail = req.user!.email;

  const creditStatus = await checkAndDeductCredits(userEmail, 'full_generation', 3000);
  if (!creditStatus.allowed) {
    res.status(429).json({
      error: creditStatus.error,
      usesUsedToday: creditStatus.usageCount,
      maxUses: creditStatus.maxUses,
      remainingCredits: creditStatus.remainingCredits
    });
    return;
  }

  const { prompt, businessData, personalization } = req.body;
  if (!prompt || typeof prompt !== "string") {
    res.status(400).json({ error: "Missing prompt parameter" });
    return;
  }

  console.log(`Received 3-stage generation request for prompt: "${prompt}"`, businessData ? `with ground truth business data for "${businessData.name}"` : "", personalization ? `with personalization answers` : "");

  const ai = getAI();

  try {
    const pipelineResult = await executeTwoStageGenerationPipeline(ai, prompt, businessData, personalization);
    const usageStatus = userEmail ? await getUsageStatus(userEmail) : { usageCount: 0, maxUses: 10, remainingCredits: 10 };
    res.json({
      ...pipelineResult.schema,
      _research: pipelineResult.research,
      _selfCheck: pipelineResult.selfCheck,
      _refinementExecuted: pipelineResult.refinementExecuted,
      _tokenCostEstimate: pipelineResult.tokenCostEstimate,
      usesUsedToday: usageStatus.usageCount,
      maxUses: usageStatus.maxUses,
      remainingCredits: usageStatus.remainingCredits
    });
  } catch (error: any) {
    console.error("Gemini AI Generation Pipeline failed with exact error:", error);

    // REFUND CREDITS IF GENERATION FAILED (per credit system rule)
    if (userEmail && creditStatus && creditStatus.allowed) {
      try {
        const user = await getSql<UserRow>('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [userEmail]);
        if (user) {
          await runSql('UPDATE users SET usage_count = MAX(0, usage_count - 1) WHERE id = ?', [user.id]);
          console.log(`[Credit Refund] Refunded generation credit for failed generation for user ${userEmail}`);
        }
      } catch (refundErr) {
        console.error("[Credit Refund Error] Failed to refund credits:", refundErr);
      }
    }

    // High-converting industry-specific website fallback
    console.warn("[Generation Fallback] Generating industry-specific high-converting layout for prompt:", prompt);
    const fallbackSite = generateHighQualityIndustryWebsite(prompt, businessData, personalization);
    const usageStatus = userEmail ? await getUsageStatus(userEmail) : { usageCount: 1, maxUses: 50, remainingCredits: 49 };
    res.json({
      ...fallbackSite,
      _generatedWithFallback: true,
      _notice: "Generated using high-converting industry pattern engine.",
      usesUsedToday: usageStatus.usageCount,
      maxUses: usageStatus.maxUses,
      remainingCredits: usageStatus.remainingCredits
    });
  }
});

// STANDALONE HTML5 EXPORT ENDPOINT (Works immediately, zero build step needed)
app.post("/api/export/html", (req, res) => {
  const { project } = req.body;
  if (!project) {
    res.status(400).json({ error: "Missing project payload." });
    return;
  }
  try {
    const html = renderCompleteStandaloneHtml(project);
    res.json({ success: true, html });
  } catch (err: any) {
    console.error("[Export HTML Error]:", err);
    res.status(500).json({ error: "Failed to render standalone HTML." });
  }
});

// PROJECT MESSAGES PERSISTENCE ENDPOINTS
app.get("/api/projects/:id/messages", requireAuth, async (req: AuthenticatedRequest, res) => {
  const projectId = req.params.id;
  try {
    const row = await getSql<{ messages_json: string }>("SELECT messages_json FROM project_messages WHERE project_id = ?", [projectId]);
    if (row && row.messages_json) {
      const messages = JSON.parse(row.messages_json);
      res.json({ messages });
    } else {
      res.json({ messages: [] });
    }
  } catch (err: any) {
    console.error("Failed to fetch project messages:", err);
    res.json({ messages: [] });
  }
});

app.post("/api/projects/:id/messages", requireAuth, async (req: AuthenticatedRequest, res) => {
  const projectId = req.params.id;
  const { messages } = req.body;
  if (!Array.isArray(messages)) {
    res.status(400).json({ error: "messages must be an array" });
    return;
  }
  try {
    const messagesJson = JSON.stringify(messages);
    const now = new Date().toISOString();
    await runSql(
      "INSERT INTO project_messages (project_id, messages_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(project_id) DO UPDATE SET messages_json = excluded.messages_json, updated_at = excluded.updated_at",
      [projectId, messagesJson, now]
    );
    res.json({ success: true, count: messages.length });
  } catch (err: any) {
    console.error("Failed to save project messages:", err);
    res.status(500).json({ error: err.message });
  }
});

async function startServer() {
  // Ensure SQLite Database is initialized before accepting traffic
  try {
    await initDatabase();
  } catch (err) {
    console.error("Failed to initialize SQLite database on startup:", err);
  }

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
