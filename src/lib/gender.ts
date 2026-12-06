/** Allowed gender values on MODEL request requirements. */
export const MODEL_GENDER_OPTIONS = [
  "Woman",
  "Man",
  "Non-binary",
  "Prefer not to say",
] as const;

export type ModelGender = (typeof MODEL_GENDER_OPTIONS)[number];

export function isModelGender(value: unknown): value is ModelGender {
  return (
    typeof value === "string" &&
    (MODEL_GENDER_OPTIONS as readonly string[]).includes(value)
  );
}

/** Human labels for request requirement keys shown on detail pages. */
export const REQUIREMENT_LABELS: Record<string, string> = {
  gender: "Gender",
  size: "Size",
  height: "Height",
  features: "Features / aesthetics",
  experience: "Experience",
  cameraModel: "Camera model",
  equipment: "Equipment",
  style: "Style",
  portfolioNote: "Portfolio note",
  brand: "Brand",
  strongPoints: "Strong points",
  productList: "Product list",
  media: "Photo / video",
  softwares: "Softwares",
  needed: "What is needed",
  dates: "Dates",
  notes: "Notes",
};

export function requirementLabel(key: string): string {
  return REQUIREMENT_LABELS[key] || key;
}
