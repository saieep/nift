import { Role, RequestType } from "@prisma/client";

export const ROLE_LABELS: Record<Role, string> = {
  CREATIVE_HEAD: "Creative head",
  PHOTOGRAPHER: "Photographer",
  MODEL: "Model",
  MAKEUP: "Makeup artist",
  EQUIPMENT: "Equipment",
  EDITOR: "Editor",
};

export const ALL_ROLES = Object.keys(ROLE_LABELS) as Role[];

export const REQUEST_TYPE_LABELS: Record<RequestType, string> = {
  MODEL: "Model",
  PHOTOGRAPHER: "Photographer",
  MAKEUP: "Makeup",
  EDITOR: "Editor",
  EQUIPMENT: "Equipment",
};

export const ALL_REQUEST_TYPES = Object.keys(REQUEST_TYPE_LABELS) as RequestType[];
