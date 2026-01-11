import crypto from "crypto";
function signPayload(payload) {
  if (!process.env.GATEWAY_SIGN_SECRET) return null;
  return crypto
    .createHmac("sha256", process.env.GATEWAY_SIGN_SECRET)
    .update(payload)
    .digest("hex");
}

export { signPayload };
