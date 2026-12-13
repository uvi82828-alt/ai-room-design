// Payment routes deliberately fail closed until provider configuration is present.
export function unavailable(json, code) { return json({ error: code }, 503); }
