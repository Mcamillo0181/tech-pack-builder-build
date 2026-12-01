export type WorkflowStep =
  | 'style_overview'
  | 'materials'
  | 'measurements'
  | 'construction'
  | 'decoration'
  | 'labels_packaging'
  | 'review'
  | 'tech_pack';

export type ResponseType = 'question' | 'review' | 'tech_pack' | 'message';

export interface ReviewItem {
  problem: string;
  blocking: boolean;
}

export interface LabelValueItem {
  label: string;
  value: string;
  is_default: boolean;
}

export interface BomItem {
  component: string;
  description: string;
  composition: string;
  colour: string;
  is_default: boolean;
}

export interface MeasurementRow {
  point: string;
  how_to_measure: string;
  base: number;
  tolerance: string;
  grade: number;
  is_default: boolean;
}

export interface RevisionLogEntry {
  version: string;
  date: string;
  changes: string;
}

export interface TechPack {
  version: string;
  date: string;
  style_overview: LabelValueItem[];
  bill_of_materials: BomItem[];
  unit: string;
  size_range: string[];
  base_size: string;
  measurements: MeasurementRow[];
  construction: LabelValueItem[];
  decoration: LabelValueItem[];
  labels_packaging: LabelValueItem[];
  open_items: string[];
  revision_log: RevisionLogEntry[];
  changes_in_this_version: string[];
}

export interface AiStructuredResponse {
  step: WorkflowStep;
  type: ResponseType;
  message: string;
  review_items?: ReviewItem[] | null;
  tech_pack?: TechPack | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  rawModelJson?: string;
  changesInThisVersion?: string[];
  reviewItems?: ReviewItem[];
}

export type GarmentOption = 'Tee' | 'Long sleeve' | 'Hoodie' | 'Sweatpants' | 'Pants';

export const WORKFLOW_STEPS: { id: WorkflowStep; label: string }[] = [
  { id: 'style_overview', label: 'Style overview' },
  { id: 'materials', label: 'Materials' },
  { id: 'measurements', label: 'Measurements' },
  { id: 'construction', label: 'Construction' },
  { id: 'decoration', label: 'Decoration' },
  { id: 'labels_packaging', label: 'Labels and packaging' },
  { id: 'review', label: 'Review' },
  { id: 'tech_pack', label: 'Tech pack' },
];
