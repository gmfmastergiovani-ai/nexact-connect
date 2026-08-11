import type { CreateCommunityInput, UpdateCommunityInput } from "../domain/community";

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function createCommunityPayload(value: unknown): CreateCommunityInput {
  const input = record(value);
  return {
    name: input.name as string,
    ...(input.description !== undefined ? { description: input.description as string } : {}),
    ...(input.categoryId !== undefined ? { categoryId: input.categoryId as CreateCommunityInput["categoryId"] } : {}),
    ...(input.language !== undefined ? { language: input.language as string } : {}),
    ...(input.visibility !== undefined ? { visibility: input.visibility as CreateCommunityInput["visibility"] } : {}),
    ...(input.rulesSummary !== undefined ? { rulesSummary: input.rulesSummary as string } : {}),
    ...(input.tags !== undefined ? { tags: input.tags as string[] } : {}),
  };
}

export function updateCommunityPayload(value: unknown): UpdateCommunityInput {
  const input = record(value);
  return {
    ...(input.name !== undefined ? { name: input.name as string } : {}),
    ...(input.description !== undefined ? { description: input.description as string } : {}),
    ...(input.categoryId !== undefined ? { categoryId: input.categoryId as UpdateCommunityInput["categoryId"] } : {}),
    ...(input.language !== undefined ? { language: input.language as string } : {}),
    ...(input.visibility !== undefined ? { visibility: input.visibility as UpdateCommunityInput["visibility"] } : {}),
    ...(input.rulesSummary !== undefined ? { rulesSummary: input.rulesSummary as string } : {}),
    ...(input.tags !== undefined ? { tags: input.tags as string[] } : {}),
  };
}
