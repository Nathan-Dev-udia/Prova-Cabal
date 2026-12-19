/** Axis-aligned bounding box on the horizontal XZ ground plane, with optional vertical slice. */
export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
}

/** World-space point that triggers an interaction when the player approaches and presses E. */
export interface Interactable {
  id: string;
  x: number;
  z: number;
  radius: number;
  prompt: string;
  onInteract: () => void;
}
