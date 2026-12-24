import {
  ArtTemplateMeta,
  InkSwatch,
  PaperSwatch,
  StampConfig,
} from '../types/stamp';

// Remove uploaded photo from localStorage after 32 seconds of inactivity (30-35s).
export const TEMP_IMAGE_STORAGE_KEY = 'cute-qr-stamp:temp-image';
export const TEMP_IMAGE_ACTIVE_KEY = 'cute-qr-stamp:temp-image-active';
export const IMAGE_INACTIVITY_TTL_MS = 32 * 1000;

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
  paperColor: '#fff7e6',
  inkColor: '#1e1635',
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

export const ART_TEMPLATES: ArtTemplateMeta[] = [
  {
    id: 'sunset',
    label: 'Sunset',
    previewBg:
      'linear-gradient(180deg, #ff7ec2 0%, #ffc48f 58%, #1d46e8 58%, #0e32cc 100%)',
    suggestedPaper: '#fff7e6',
    suggestedInk: '#1e1635',
  },
  {
    id: 'strawberry',
    label: 'Berry',
    previewBg:
      'linear-gradient(135deg, #ffd1e1 0%, #ff85ad 55%, #ff5a8b 100%)',
    suggestedPaper: '#fde2ec',
    suggestedInk: '#4d1431',
  },
  {
    id: 'clouds',
    label: 'Sky',
    previewBg:
      'linear-gradient(180deg, #6cb8ff 0%, #bfe1ff 70%, #eef7ff 100%)',
    suggestedPaper: '#dff0ff',
    suggestedInk: '#162547',
  },
  {
    id: 'checker',
    label: 'Checker',
    previewBg:
      'conic-gradient(#ff99c8 90deg, #fff1a8 90deg 180deg, #ff99c8 180deg 270deg, #fff1a8 270deg)',
    suggestedPaper: '#fff4c2',
    suggestedInk: '#15141a',
  },
  {
    id: 'matcha',
    label: 'Matcha',
    previewBg:
      'linear-gradient(180deg, #c9f0b8 0%, #8ad17f 60%, #4e9e54 100%)',
    suggestedPaper: '#e6f8e2',
    suggestedInk: '#123628',
  },
  {
    id: 'peachy',
    label: 'Peach',
    previewBg:
      'linear-gradient(180deg, #ffe2a8 0%, #ff9f7f 55%, #ff6b6b 100%)',
    suggestedPaper: '#ffe5d6',
    suggestedInk: '#382219',
  },
  {
    id: 'disco',
    label: 'Disco',
    previewBg:
      'linear-gradient(135deg, #b88cff 0%, #ff70b8 50%, #ffcf5c 100%)',
    suggestedPaper: '#eee3ff',
    suggestedInk: '#15141a',
  },
  {
    id: 'mint',
    label: 'Mint',
    previewBg: '#d9f4e7',
    suggestedPaper: '#e6f8e2',
    suggestedInk: '#123628',
  },
  {
    id: 'lavender',
    label: 'Lilac',
    previewBg: '#e6dcff',
    suggestedPaper: '#eee3ff',
    suggestedInk: '#1e1635',
  },
  {
    id: 'butter',
    label: 'Butter',
    previewBg: '#fff2ba',
    suggestedPaper: '#fff4c2',
    suggestedInk: '#382219',
  },
  {
    id: 'blush',
    label: 'Blush',
    previewBg: '#ffe0ec',
    suggestedPaper: '#fde2ec',
    suggestedInk: '#4d1431',
  },
  {
    id: 'none',
    label: 'Plain',
    previewBg: '#fbf7ee',
    suggestedPaper: '#fbf7ee',
    suggestedInk: '#15141a',
  },
];
