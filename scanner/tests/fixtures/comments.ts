// This file previously used verifyMessage and ecrecover
/*
 * Deprecated imports and calls:
 * import * as secp from "@noble/secp256k1";
 * const account = privateKeyToAccount(key);
 * Keypair.fromSecretKey(secret);
 * personal_sign and eth_signTypedData
 */
export const docString = "Legacy protocols used verifyMessage and privateKeyToAccount for authentication";
export const serviceUrl = "https://example.com/auth/secp256k1";
