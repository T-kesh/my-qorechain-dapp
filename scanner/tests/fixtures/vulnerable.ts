import * as secp from "@noble/secp256k1";
import { privateKeyToAccount } from "viem/accounts";
import { verifyMessage } from "ethers";

export function authenticate(message: string, signature: string, privateKey: `0x${string}`) {
  const valid = verifyMessage(message, signature);
  const account = privateKeyToAccount(privateKey);
  return { valid, account, secp };
}
