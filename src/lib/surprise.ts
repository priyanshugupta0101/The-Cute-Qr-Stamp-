import {
  ART_TEMPLATES,
  CAPTION_PRESETS,
  TAG_PRESETS,
} from '../constants/presets';
import {
  DotStyle,
  FrameStyle,
  PerforationShape,
  StampConfig,
} from '../types/stamp';

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function createSurpriseConfig(prev: StampConfig): StampConfig {
  const templates = ART_TEMPLATES.filter((t) => t.id !== 'none');
  const chosenArt = pick(templates.filter((t) => t.id !== prev.artTemplate));
  const dotStyles: DotStyle[] = ['dots', 'square', 'circle', 'diamond'];
  const frameStyles: FrameStyle[] = ['stamp', 'stamp', 'card', 'stamp'];
  const perfShapes: PerforationShape[] = ['round', 'scallop'];

  const nextCaption = pick(CAPTION_PRESETS.filter((c) => c !== prev.caption));
  const nextTag = pick(TAG_PRESETS.filter((t) => t !== prev.tag));

  return {
    ...prev,
    artTemplate: chosenArt.id,
    uploadedImage: null,
    artBrightness: 100,
    artOpacity: 100,
    dotStyle: pick(dotStyles),
    dotSize: Number((0.84 + Math.random() * 0.12).toFixed(2)),
    skinMode: 'blend',
    scanSafety: 60 + Math.floor(Math.random() * 20),
    lockPatterns: true,
    frameStyle: pick(frameStyles),
    paperColor: chosenArt.suggestedPaper,
    inkColor: chosenArt.suggestedInk,
    showCaption: true,
    caption: nextCaption,
    showTag: true,
    tag: nextTag,
    showPerforation: true,
    perforationShape: pick(perfShapes),
    perforationSize: 4 + Math.floor(Math.random() * 4),
    showInnerBorder: true,
  };
}
