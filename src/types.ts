export type DotStyle = 'dots' | 'square' | 'circle' | 'diamond';

export type FrameStyle = 'stamp' | 'card' | 'plain';

export type SkinMode = 'blend' | 'solid' | 'tinted';

export type ErrorCorrection = 'L' | 'M' | 'Q' | 'H';

export type PerforationShape = 'round' | 'scallop';

export type SpotlightShape = 'circle' | 'heart' | 'square';

export type SpotlightMode = 'window' | 'glow';

export type ArtTemplateId =
  | 'sunset'
  | 'strawberry'
  | 'clouds'
  | 'checker'
  | 'matcha'
  | 'peachy'
  | 'disco'
  | 'none';

export type TabId = 'link' | 'art' | 'dots' | 'stamp';

export interface StampConfig {
  // Link & QR encoding
  text: string;
  errorCorrection: ErrorCorrection;

  // Art
  artTemplate: ArtTemplateId;
  uploadedImage: string | null; // data URL
  artZoom: number; // 1.0 - 2.2
  artOffsetX: number; // -50 - 50
  artOffsetY: number; // -50 - 50
  artBrightness: number; // 70 - 135
  artOpacity: number; // 0 - 100

  // Dots
  dotStyle: DotStyle;
  dotSize: number; // 0.5 - 1.0

  // Skin: Scan safety + Spotlight
  skinMode: SkinMode;
  scanSafety: number; // 0 - 100
  lockPatterns: boolean; // keep finder & timing crisp
  spotlightEnabled: boolean;
  spotlightShape: SpotlightShape;
  spotlightMode: SpotlightMode;
  spotlightSize: number; // 14 - 40 (% of QR width)
  spotlightX: number; // 20 - 80 (% of QR width)
  spotlightY: number; // 20 - 80 (% of QR height)

  // Stamp / Frame style
  frameStyle: FrameStyle;
  paperColor: string;
  inkColor: string;
  showCaption: boolean;
  caption: string;
  showTag: boolean;
  tag: string;
  showPerforation: boolean;
  perforationShape: PerforationShape;
  perforationSize: number; // 1 - 10
  showInnerBorder: boolean;
  tiltPreview: boolean;
}

export const DEFAULT_CONFIG: StampConfig = {
  text: 'https://example.com',
  errorCorrection: 'H',

  artTemplate: 'sunset',
  uploadedImage: null,
  artZoom: 1,
  artOffsetX: 0,
  artOffsetY: 0,
  artBrightness: 100,
  artOpacity: 100,

  dotStyle: 'diamond',
  dotSize: 0.92,

  skinMode: 'blend',
  scanSafety: 62,
  lockPatterns: true,
  spotlightEnabled: false,
  spotlightShape: 'circle',
  spotlightMode: 'glow',
  spotlightSize: 28,
  spotlightX: 50,
  spotlightY: 50,

  frameStyle: 'stamp',
  paperColor: '#e6f8e2',
  inkColor: '#15141a',
  showCaption: true,
  caption: 'scan me bestie',
  showTag: true,
  tag: '25¢',
  showPerforation: true,
  perforationShape: 'round',
  perforationSize: 5,
  showInnerBorder: true,
  tiltPreview: true,
};

export interface PaperSwatch {
  name: string;
  hex: string;
}

export const PAPER_SWATCHES: PaperSwatch[] = [
  { name: 'Mint', hex: '#e6f8e2' },
  { name: 'Butter', hex: '#fff4c2' },
  { name: 'Blush', hex: '#fde2ec' },
  { name: 'Sky', hex: '#dff0ff' },
  { name: 'Lilac', hex: '#eee3ff' },
  { name: 'Peach', hex: '#ffe5d6' },
  { name: 'Cream', hex: '#fbf7ee' },
  { name: 'White', hex: '#ffffff' },
];

export interface InkSwatch {
  name: string;
  hex: string;
}

export const INK_SWATCHES: InkSwatch[] = [
  { name: 'Ink', hex: '#15141a' },
  { name: 'Cocoa', hex: '#382219' },
  { name: 'Navy', hex: '#162547' },
  { name: 'Berry', hex: '#4d1431' },
  { name: 'Pine', hex: '#123628' },
];

export const CAPTION_PRESETS = [
  'scan me bestie',
  'open for a surprise',
  'say hi!',
  'join the wifi',
  'made with love',
  'tap my link',
];

export const TAG_PRESETS = ['25¢', '5¢', '10¢', 'LOVE', 'VIP', '#01', 'AIR', '★'];

export interface ArtTemplateMeta {
  id: ArtTemplateId;
  label: string;
  previewBg: string;
  suggestedPaper: string;
  suggestedInk: string;
}

export const ART_TEMPLATES: ArtTemplateMeta[] = [
  {
    id: 'sunset',
    label: 'Sunset',
    previewBg: 'linear-gradient(180deg, #ff7ec2 0%, #ffc48f 58%, #1d46e8 58%, #0e32cc 100%)',
    suggestedPaper: '#e6f8e2',
    suggestedInk: '#15141a',
  },
  {
    id: 'strawberry',
    label: 'Berry',
    previewBg: 'linear-gradient(135deg, #ffd1e1 0%, #ff85ad 55%, #ff5a8b 100%)',
    suggestedPaper: '#fde2ec',
    suggestedInk: '#4d1431',
  },
  {
    id: 'clouds',
    label: 'Sky',
    previewBg: 'linear-gradient(180deg, #6cb8ff 0%, #bfe1ff 70%, #eef7ff 100%)',
    suggestedPaper: '#dff0ff',
    suggestedInk: '#162547',
  },
  {
    id: 'checker',
    label: 'Checker',
    previewBg: 'conic-gradient(#ff99c8 90deg, #fff1a8 90deg 180deg, #ff99c8 180deg 270deg, #fff1a8 270deg)',
    suggestedPaper: '#fff4c2',
    suggestedInk: '#15141a',
  },
  {
    id: 'matcha',
    label: 'Matcha',
    previewBg: 'linear-gradient(180deg, #c9f0b8 0%, #8ad17f 60%, #4e9e54 100%)',
    suggestedPaper: '#e6f8e2',
    suggestedInk: '#123628',
  },
  {
    id: 'peachy',
    label: 'Peach',
    previewBg: 'linear-gradient(180deg, #ffe2a8 0%, #ff9f7f 55%, #ff6b6b 100%)',
    suggestedPaper: '#ffe5d6',
    suggestedInk: '#382219',
  },
  {
    id: 'disco',
    label: 'Disco',
    previewBg: 'linear-gradient(135deg, #b88cff 0%, #ff70b8 50%, #ffcf5c 100%)',
    suggestedPaper: '#eee3ff',
    suggestedInk: '#15141a',
  },
  {
    id: 'none',
    label: 'Plain',
    previewBg: '#fbf7ee',
    suggestedPaper: '#fbf7ee',
    suggestedInk: '#15141a',
  },
];

export interface ScanReport {
  level: 'great' | 'good' | 'tricky';
  label: string;
  tip: string;
  contrast: number;
}
