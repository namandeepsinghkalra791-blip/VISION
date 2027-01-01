// ==========================================
// VISION AI BRAIN - SECURE NODE.JS SERVER
// ==========================================

const express = require("express");
const path = require("path");
const OpenAI = require("openai");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

// OpenAI client: API key is read privately from environment
const client = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

// Middleware
app.use(express.json({ limit: "20kb" }));

// Serve index.html and other frontend files
app.use(express.static(__dirname));

// Basic in-memory request limit
const requestCounts = new Map();

function rateLimit(req, res, next) {
  const ip = req.ip;
  const now = Date.now();
  const windowMs = 60 * 1000;
  const maxRequests = 15;

  let record = requestCounts.get(ip);

  if (!record || now - record.start > windowMs) {
    record = { start: now, count: 0 };
  }

  record.count++;
  requestCounts.set(ip, record);

  if (record.count > maxRequests) {
    return res.status(429).json({
      error: "Too many requests. Please wait a minute."
    });
  }

  next();
}

// Health check
app.get("/api/status", (req, res) => {
  res.json({
    name: "VISION",
    status: "ONLINE",
    aiConnected: Boolean(client),
    version: "1.0.0"
  });
});

// AI CHAT ENDPOINT
app.post("/api/chat", rateLimit, async (req, res) => {
  try {
    if (!client) {
      return res.status(503).json({
        error: "AI is not configured. Server API key is missing."
      });
    }

    const message = req.body?.message;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "Please send a valid message."
      });
    }

    if (message.length > 4000) {
      return res.status(400).json({
        error: "Message is too long. Maximum 4000 characters."
      });
    }

    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-6.3-astra",

      instructions: `
You are VISION, a helpful personal AI assistant.

LANGUAGE:
- Understand English, Hindi and Punjabi.
- Prefer natural Punjabi written in English letters (Roman Punjabi).
- If the user speaks English, reply in English.
- Keep responses clear and conversational.

PERSONALITY:
- Be intelligent, respectful and helpful.
- Give practical explanations.
- Do not pretend to control devices or applications.
- Never claim an action was completed unless it really was.

SAFETY:
- Do not execute operating-system commands.
- Do not request passwords, API keys or private credentials.
- Ask for confirmation before any future connected action.
- Do not claim camera or microphone access unless the browser confirms it.
      `,

      input: message,
      max_output_tokens: 500
    });

    const answer = response.output_text || "I could not generate a response.";

    res.json({
      success: true,
      assistant: "VISION",
      reply: answer
    });

  } catch (error) {
    console.error("VISION AI ERROR:", error.message);

    res.status(500).json({
      error: "VISION AI could not process your request. Please try again."
    });
  }
});

// Unknown API routes
app.use("/api", (req, res) => {
  res.status(404).json({
    error: "API route not found."
  });
});

// Start server
app.listen(PORT, () => {
  console.log("--------------------------------");
  console.log("       VISION SYSTEM");
  console.log("--------------------------------");
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`AI configured: ${Boolean(client)}`);
  console.log("--------------------------------");
});
