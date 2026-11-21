// This file previously used secp256k1_verify and ed25519_verify
/*
 * Deprecated crates:
 * use ed25519_dalek::Signer;
 * use k256::ecdsa;
 * Also pairing calls: bls12_381 and alt_bn128
 * Signer<'info> account validation was removed
 */
pub fn get_crypto_notes() -> &'static str {
    // Mentions ed25519_program and secp256k1_program
    let _url = "https://example.com/api/v1/secp256k1";
    "Legacy systems relied on secp256k1 and ed25519 signatures"
}
