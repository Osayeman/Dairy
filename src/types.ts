export type DoodleTheme = 'love' | 'crazy' | 'excited' | 'fun' | 'laugh' | 'cute';

export type MediaType = 'image' | 'video' | 'sketch-svg' | 'empty';

export interface MemoryItem {
  id: number; // 1 to 12
  title: string;
  date: string;
  location: string;
  caption: string;
  doodleTheme: DoodleTheme;
  mediaType: MediaType;
  /** External URL or built-in /src/assets/images/... path */
  mediaSrc: string;
  /** Optional key referencing an uploaded blob in IndexedDB */
  indexedDbKey?: string;
  /** Original uploaded filename for admin display */
  mediaName?: string;
  /** Identifier for built-in hand-drawn SVG sketch scenes (used for slots 6–12) */
  sketchScene?: SketchSceneId;
  /** Subtle tilt angle (-3 to 3 deg) for authentic sketchbook placement */
  tilt: number;
}

export type SketchSceneId =
  | 'sunset-pier'
  | 'lantern-rooftop'
  | 'morning-bakery'
  | 'autumn-bicycle'
  | 'vinyl-evening'
  | 'seaside-shells'
  | 'winter-cocoa';

export interface ClosingRemark {
  heading: string;
  message: string;
  signature: string;
  date: string;
}

export interface DiarySettings {
  title: string;
  subtitle: string;
  coverOwner: string;
  coverYear: string;
  coverTagline: string;
  coverButtonLabel: string;
  coverHint: string;
  dedication: string;
  adminPasscodeHash: string;
}

export interface DiaryState {
  settings: DiarySettings;
  memories: MemoryItem[]; // Always length 12
  closingRemark: ClosingRemark;
}

export interface DoodleMeta {
  id: DoodleTheme;
  label: string;
  description: string;
  accent: string;
  accentSoft: string;
}

export const DOODLE_THEMES: DoodleMeta[] = [
  {
    id: 'love',
    label: 'Love Doodles',
    description: 'Sketched hearts, arrows & rosebuds',
    accent: '#b54d4c',
    accentSoft: '#e4b3b1',
  },
  {
    id: 'crazy',
    label: 'Crazy Moments',
    description: 'Wild spirals, lightning & zigzags',
    accent: '#b07b28',
    accentSoft: '#e7d0a4',
  },
  {
    id: 'excited',
    label: 'Excited Doodles',
    description: 'Sunburst rays, sparks & stars',
    accent: '#c96245',
    accentSoft: '#ecc2b3',
  },
  {
    id: 'fun',
    label: 'Fun Doodles',
    description: 'Paper planes, music notes & balloons',
    accent: '#43607d',
    accentSoft: '#b8ccdf',
  },
  {
    id: 'laugh',
    label: 'Laugh Doodles',
    description: 'Joy waves, comic bursts & grins',
    accent: '#58785a',
    accentSoft: '#bfd3c0',
  },
  {
    id: 'cute',
    label: 'Cute Doodles',
    description: 'Daisies, puffy clouds & bow ribbons',
    accent: '#7d5b7f',
    accentSoft: '#d8c5d9',
  },
];
