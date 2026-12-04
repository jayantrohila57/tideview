const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);

export function isLoopbackHost(hostHeader: string | undefined): boolean {
	if (!hostHeader) {
		return false;
	}
	const host = hostHeader.split(":")[0]?.toLowerCase();
	return host !== undefined && LOOPBACK_HOSTS.has(host);
}

export function isAllowedApiOrigin(
	origin: string | undefined,
	hostHeader: string | undefined,
): boolean {
	if (!origin) {
		return true;
	}
	try {
		const url = new URL(origin);
		const originHost = url.hostname.toLowerCase();
		if (!LOOPBACK_HOSTS.has(originHost)) {
			return false;
		}
		const requestHost = hostHeader?.split(":")[0]?.toLowerCase();
		return requestHost === undefined || originHost === requestHost;
	} catch {
		return false;
	}
}
