import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Configuración de CORS restringida al origen configurado
app.use(
  cors({
    origin: process.env.ALLOWED_ORIGIN || "*",
    methods: ["POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  })
);
app.use(express.json({ limit: "20kb" }));

// Inicialización explícita con Google AI Studio (sin Vertex AI)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  vertexai: false,
});

// Cadena de fallback ante indisponibilidad o límites de cuota
const MODEL_FALLBACK_CHAIN = [
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-2.0-flash-lite",
];

// Capa 1: Respuestas locales instantáneas (0 latencia, 0 consumo de cuota)
const LOCAL_PRESETS = [
  {
    keywords: ["servicios", "hacen", "ofrecen"],
    reply:
      "Desarrollamos sitios web estratégicos, invitaciones digitales interactivas, automatizaciones con IA y soluciones digitales a medida.",
  },
  {
    keywords: ["presupuesto", "precio", "costo", "cotizacion"],
    reply:
      "Cada proyecto se cotiza según su alcance funcional. Podés contarnos qué necesitás automatizar o desarrollar y te preparamos una propuesta.",
  },
];

function matchLocalPreset(message) {
  const normalized = message
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  return LOCAL_PRESETS.find((preset) =>
    preset.keywords.some((kw) => normalized.includes(kw))
  );
}

// Capa 2: Inferencia con IA y fallback automático entre modelos
async function generateWithFallback(userMessage) {
  let lastError = null;

  for (const model of MODEL_FALLBACK_CHAIN) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: userMessage,
        config: {
          systemInstruction:
            "Sos un asistente virtual profesional de una consultora tecnológica. Respondé de forma clara, breve y orientada a soluciones.",
          temperature: 0.5,
          maxOutputTokens: 350,
        },
      });

      if (response?.text) {
        return { text: response.text, modelUsed: model };
      }
    } catch (error) {
      lastError = error;
      console.warn(`[Fallback] Falló el modelo ${model}:`, error.message);
    }
  }

  throw lastError || new Error("Ningún modelo disponible respondió.");
}

app.post("/api/chat", async (req, res) => {
  try {
    const message = String(req.body?.message || "").trim();
    if (!message) {
      return res.status(400).json({ error: "El mensaje no puede estar vacío." });
    }

    // 1. Evaluar respuesta local inmediata
    const preset = matchLocalPreset(message);
    if (preset) {
      return res.json({
        reply: preset.reply,
        source: "local-preset",
      });
    }

    // 2. Si es consulta abierta, consultar Gemini con fallback
    const aiResult = await generateWithFallback(message);
    return res.json({
      reply: aiResult.text,
      source: aiResult.modelUsed,
    });
  } catch (error) {
    console.error("[/api/chat] Error:", error.message);
    return res.status(503).json({
      error:
        "El asistente está experimentando alta demanda. Por favor intentá nuevamente en unos segundos.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`SNA AI Backend escuchando en puerto ${PORT}`);
});
