export interface Dish {
  id: string;
  name: string;
  description: string;
  selected: boolean;
}

export enum PhotoStyle {
  RUSTIC = 'Rustic/Dark',
  MODERN = 'Bright/Modern',
  SOCIAL = 'Social Media (Top-Down)',
}

export enum ImageSize {
  SIZE_1K = '1K',
  SIZE_2K = '2K',
  SIZE_4K = '4K',
}

export interface GeneratedImage {
  id: string; // matches dish id
  dishName: string;
  imageUrl: string; // base64 data url
  status: 'loading' | 'success' | 'error' | 'idle';
  error?: string;
  history: string[]; // history of image urls (for undo potentially, or just tracking edits)
}

export interface GenerationConfig {
  style: PhotoStyle;
  size: ImageSize;
}