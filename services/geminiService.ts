import { GoogleGenAI, Type } from "@google/genai";
import { DrumSpecs } from "../types";

export const getTuningExpertAdvice = async (specs: DrumSpecs) => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) return null;

  const ai = new GoogleGenAI({ apiKey });
  
  const prompt = `Actúa como un Maestro Técnico de Batería de clase mundial.
  Calcula el LUG PITCH exacto (frecuencia en cada tornillo) para lograr un sonido perfecto de ${specs.genre}.
  
  ESPECIFICACIONES DEL TAMBOR:
  - Tipo: ${specs.type} (${specs.diameter}"x${specs.depth}")
  - Material del casco: ${specs.material} (${specs.brand} ${specs.model})
  - Tensores: ${specs.lugs}
  - Parche Bateador: ${specs.batterBrand} ${specs.batterModel}
  - Parche Resonante: ${specs.resonantBrand} ${specs.resonantModel}

  CONSIDERACIONES TÉCNICAS:
  - Genera una secuencia de afinación en cruz (star pattern) específica para ${specs.lugs} tensores.
  - El resonante debe complementar al bateador según el estilo ${specs.genre}.
  - Para madera(${specs.material}), busca un tono cálido; para metal, controla armónicos.

  Responde estrictamente en JSON:
  {
    "recommendedHzBatter": número,
    "recommendedHzReso": número,
    "noteName": "Nota fundamental resultante",
    "tuningSequence": [1, 6, 3, 8, ...], // Secuencia en cruz según lugs
    "explanation": "Breve análisis de por qué esta configuración es ideal para este material y género.",
    "instructions": ["Paso 1: Asentar parche...", "Paso 2: Afinar resonante primero..."]
  }
  Usa frecuencias reales y precisas.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendedHzBatter: { type: Type.NUMBER },
            recommendedHzReso: { type: Type.NUMBER },
            noteName: { type: Type.STRING },
            tuningSequence: { type: Type.ARRAY, items: { type: Type.INTEGER } },
            explanation: { type: Type.STRING },
            instructions: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["recommendedHzBatter", "recommendedHzReso", "noteName", "tuningSequence", "explanation", "instructions"]
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Gemini Error:", error);
    return null;
  }
};