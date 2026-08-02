export interface Principal {
  subjectId: string;
  roles: readonly string[];
  issuer: string;
}

export interface Authenticator {
  authenticate(request: Request): Promise<Principal | null>;
}

export interface Authorizer {
  can(principal: Principal, action: string, resource?: string): Promise<boolean>;
}

