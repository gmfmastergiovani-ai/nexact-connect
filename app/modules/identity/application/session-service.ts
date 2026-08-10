import { UnauthorizedError, ValidationError } from "@/app/core/http/errors";
import type { DeviceInput, IdentityProvider, SessionRepository } from "./ports";

export class SessionService {
  constructor(
    private readonly identityProvider: IdentityProvider,
    private readonly sessions: SessionRepository,
  ) {}

  async login(request: Request, device: DeviceInput, correlationId: string) {
    if (device.fingerprint.length < 8 || device.fingerprint.length > 256) throw new ValidationError("Device fingerprint is invalid");
    if (!device.platform.trim() || device.platform.length > 40 || !device.clientName.trim() || device.clientName.length > 120 || (device.approximateLocation?.length ?? 0) > 120) throw new ValidationError("Device information is invalid");
    const identity = await this.identityProvider.authenticate(request);
    if (!identity) throw new UnauthorizedError("Invalid NEXACT ID identity");
    return this.sessions.establish(identity, device, correlationId);
  }
}
