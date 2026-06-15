export interface SegmentationResult {
  maskUrl: string;
  maskData: number[][];
  confidence: number;
}

export interface SegmentationProvider {
  segment(imageUrl: string, point?: { x: number; y: number }): Promise<SegmentationResult>;
}
