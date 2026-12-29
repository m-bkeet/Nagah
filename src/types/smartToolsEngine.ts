/**
 * Nagah Smart Teaching Tools Engine & Registry (Prompt #08)
 * Manages active tools, drawing state, annotations, highlighter, laser pointer,
 * spotlight, dimmer, shapes, arrows, text notes, and click-through modes.
 */

export type SmartToolId = 
  | 'PEN'
  | 'HIGHLIGHTER'
  | 'LASER'
  | 'SPOTLIGHT'
  | 'DIMMER'
  | 'ARROWS'
  | 'SHAPES'
  | 'TEXT_NOTE';

export type OverlayMode = 'DRAW' | 'PRESENTATION' | 'CLICK_THROUGH';

export interface SmartToolSettings {
  penColor: string;
  penSize: number;
  highlighterColor: string;
  highlighterSize: number;
  highlighterOpacity: number;
  laserColor: string;
  spotlightRadius: number;
  dimmerOpacity: number;
  arrowColor: string;
  shapeType: 'rectangle' | 'circle' | 'line';
  shapeColor: string;
  textSize: number;
  textColor: string;
  toolbarPosition: 'TOP' | 'BOTTOM' | 'LEFT' | 'RIGHT' | 'FLOATING';
}

export interface AnnotationElement {
  id: string;
  type: 'pen' | 'highlighter' | 'arrow' | 'shape' | 'text';
  color: string;
  size: number;
  opacity?: number;
  points?: { x: number; y: number }[];
  startX?: number;
  startY?: number;
  endX?: number;
  endY?: number;
  shapeType?: 'rectangle' | 'circle' | 'line';
  text?: string;
  x?: number;
  y?: number;
}

export const DEFAULT_SMART_TOOL_SETTINGS: SmartToolSettings = {
  penColor: '#ef4444', // red
  penSize: 3,
  highlighterColor: '#facc15', // yellow
  highlighterSize: 18,
  highlighterOpacity: 0.4,
  laserColor: '#ff0000',
  spotlightRadius: 120,
  dimmerOpacity: 0.5,
  arrowColor: '#3b82f6', // blue
  shapeType: 'rectangle',
  shapeColor: '#10b981', // emerald
  textSize: 16,
  textColor: '#ffffff',
  toolbarPosition: 'BOTTOM'
};
