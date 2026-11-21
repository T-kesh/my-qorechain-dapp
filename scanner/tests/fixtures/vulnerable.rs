use cosmwasm_std::{Deps, Response, StdResult};
use ed25519_dalek::Verifier;

pub fn execute_verification(deps: Deps, hash: &[u8], sig: &[u8], pubkey: &[u8]) -> StdResult<Response> {
    deps.api.secp256k1_verify(hash, sig, pubkey)?;
    deps.api.ed25519_verify(hash, sig, pubkey)?;
    Ok(Response::new())
}
