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
  | 'mint'
  | 'lavender'
  | 'butter'
  | 'blush'
  | 'none';

export type TabId = 'link' | 'art' | 'dots' | 'stamp';

export interface StampConfig {
  // Link & QR encoding
  text: string;
  errorCorrection: ErrorCorrection;

  // Art
  artTemplate: ArtTemplateId;
  uploadedImage: string | null; // temporary data URL in localStorage (auto-clears after inactivity)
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

export interface PaperSwatch {
  name: string;
  hex: string;
}

export interface InkSwatch {
  name: string;
  hex: string;
}

export interface ArtTemplateMeta {
  id: ArtTemplateId;
  label: string;
  previewBg: string;
  suggestedPaper: string;
  suggestedInk: string;
}

export interface ScanReport {
  level: 'great' | 'good' | 'tricky';
  label: string;
  tip: string;
  contrast: number;
}
