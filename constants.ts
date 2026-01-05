import { PhotoStyle } from './types';

export const STYLE_PROMPTS: Record<PhotoStyle, string> = {
  [PhotoStyle.RUSTIC]: "Moody lighting, dark wooden table background, rustic ceramic plates, deep shadows, cinematic depth of field, warm tones, steam rising, cozy atmosphere.",
  [PhotoStyle.MODERN]: "High key lighting, bright white marble background, clean lines, minimalist plating, sharp focus, cool tones, professional studio lighting, magazine quality.",
  [PhotoStyle.SOCIAL]: "Flat lay photography, direct top-down view, vibrant colors, trendy styling, organized composition, soft natural lighting, instagram aesthetic.",
};

export const MODELS = {
  MENU_PARSER: 'gemini-3-flash-preview',
  IMAGE_GENERATOR: 'gemini-3-pro-image-preview', // Nano Banana Pro
  IMAGE_EDITOR: 'gemini-2.5-flash-image', // Nano Banana
};