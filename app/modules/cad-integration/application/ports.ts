import type { CadClientDescriptor, CadProjectContextView, CadSessionView } from "../domain/cad-integration";

export interface CadIntegrationRepository {
  registerSession(authSessionId: string, userId: string, client: CadClientDescriptor, negotiatedCapabilities: readonly string[], correlationId: string): Promise<CadSessionView>;
  findSession(authSessionId: string): Promise<CadSessionView | null>;
  revokeSession(authSessionId: string, userId: string, correlationId: string): Promise<void>;
  revokeInstance(authSessionId: string, userId: string, correlationId: string): Promise<void>;
  getProjectContext(authSessionId: string): Promise<{ projectId: string; selectedAt: string } | null>;
  setProjectContext(authSessionId: string, userId: string, workspaceId: string, projectId: string, correlationId: string): Promise<void>;
  clearProjectContext(authSessionId: string, userId: string, correlationId: string): Promise<void>;
}

export type CadAuthenticatedSession = { authSessionId: string; userId: string; cad: CadSessionView };
export type { CadProjectContextView };
