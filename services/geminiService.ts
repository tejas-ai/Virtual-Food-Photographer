import { GoogleGenAI, Type } from "@google/genai";
import { MODELS, STYLE_PROMPTS } from "../constants";
import { Dish, GenerationConfig, ImageSize } from "../types";

// Helper to ensure we get a fresh instance with the potentially newly selected key
const getAiClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const parseMenuText = async (text: string): Promise<Dish[]> => {
  const ai = getAiClient();
  
  const prompt = `Extract a list of dishes from the following menu text. Return a JSON array where each object has a 'name' and a short 'description' of the food visuals. If no description is present, infer one based on the name.
  
  Menu Text:
  ${text}`;

  const response = await ai.models.generateContent({
    model: MODELS.MENU_PARSER,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            description: { type: Type.STRING },
          },
          required: ["name", "description"],
        },
      },
    },
  });

  try {
    const jsonStr = response.text || "[]";
    const parsed = JSON.parse(jsonStr);
    return parsed.map((item: any, index: number) => ({
      ...item,
      id: `dish-${Date.now()}-${index}`,
      selected: true,
    }));
  } catch (e) {
    console.error("Failed to parse menu JSON", e);
    return [];
  }
};

export const generateFoodImage = async (
  dish: Dish,
  config: GenerationConfig
): Promise<string> => {
  const ai = getAiClient();
  const stylePrompt = STYLE_PROMPTS[config.style];
  
  const fullPrompt = `Professional food photography of ${dish.name}. ${dish.description}. ${stylePrompt} Extremely detailed, 8k, photorealistic, delicious.`;

  // Determine aspectRatio based on style - Top down often looks best square or 4:5, but we'll stick to 1:1 for simplicity unless specified.
  // The prompt asked for 'Social Media' (top-down), let's use 4:5 for social if possible, but 1:1 is safest default.
  // gemini-3-pro-image-preview supports 1:1, 3:4, 4:3, 9:16, 16:9.
  
  const aspectRatio = config.style === 'Social Media (Top-Down)' ? '3:4' : '1:1';

  const response = await ai.models.generateContent({
    model: MODELS.IMAGE_GENERATOR,
    contents: {
      parts: [{ text: fullPrompt }],
    },
    config: {
      imageConfig: {
        imageSize: config.size,
        aspectRatio: aspectRatio,
      },
    },
  });

  // Extract image
  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }

  throw new Error("No image generated");
};

export const editFoodImage = async (
  base64Image: string,
  instruction: string
): Promise<string> => {
  const ai = getAiClient();
  
  // Remove data URL prefix if present for the API call payload
  const base64Data = base64Image.replace(/^data:image\/\w+;base64,/, "");
  
  const response = await ai.models.generateContent({
    model: MODELS.IMAGE_EDITOR,
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Data,
            mimeType: "image/png",
          },
        },
        {
          text: instruction,
        },
      ],
    },
    // No responseMimeType/responseSchema for Nano Banana image models
  });

   // Extract image
   for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }

  throw new Error("No edited image returned");
};
