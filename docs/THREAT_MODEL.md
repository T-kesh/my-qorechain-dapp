# Security and evidence model

## Assets and trust

Local source, source snippets in reports, report integrity, wallet keys, signing authority and honest coverage are the primary assets. The browser, installed wallet and dependencies must be trustworthy. Chain receipts rely on the selected public RPC/REST endpoints and QoreChain consensus. An attacker controlling an endpoint could lie to a single client; compare independent infrastructure for stronger assurance.

The scanner is a **discovery tool**, not an auditor. An attacker can modify their own report and recompute its digest; a self-consistent digest is not authorship, review or correctness. An existing public chain receipt makes later modification detectable for a reader who checks the original transaction and exact report.

## Local analysis

No uploaded source is executed or sent to the server. A worker bounds its input to 200 files/200 KB each/2 MB combined, with a 30-second UI timeout. This bounds work, not every browser resource. Imported evidence is capped at 5 MB and structurally validated before display; React escapes source text. JSON history includes matched snippets and requires explicit persistence opt-in. Turning persistence off removes the new history storage. Clear history also removes the old application's history key.

Do not paste secrets. A report may include a source line containing a secret; review exports before sharing them. File fingerprints do not conceal low-entropy or public source. Browser extensions and a compromised host can still read local inputs.

## Repository and HTTP paths

Only HTTPS GitHub repository root URLs are accepted. Requests go to fixed GitHub hosts, reject redirects and require public metadata even with a server token. A commit hash pins tree and file reads. Download gaps and oversized files are disclosed; truncated trees are refused. Source is bounded to 2 MB. Upstream timeouts and a 60-second total signal constrain remote work. JSON bodies are read through a byte-bound stream before parsing. Error responses omit upstream exception internals.

Rate limiting is process-local and keys off the forwarded client IP. A reverse proxy must overwrite spoofed forwarded headers. Distributed public deployments require shared/edge rate limiting. This implementation does not claim global abuse prevention.

## Report semantics

Canonical JSON sorts object keys and preserves array order, UTF-8 encoded then SHA-256 hashed. This is a documented project format, not a claim to implement every RFC 8785 number/unicode edge case. Unknown/empty input cannot receive a successful no-findings report. Findings and score are heuristic. Imported reports are self-consistent evidence; authenticity requires a known signer/receipt or another trusted channel.

Baseline comparison matches occurrences by file, rule and snippet, ignoring line movement. Formatting changes may change identity. Missing files and unequal scopes can account for removed findings. Removal is not a secure-fix certification.

## Native receipts

QoreX builds a hybrid native self-transfer with a fingerprint memo. The app explicitly distinguishes `shielded` from downgraded/pending/classical/unknown responses. All signing requires wallet approval; no raw key is accepted by the webpage. Confirmation reads check success, exact memo and the expected self-transfer shape. They do not independently verify the ML-DSA extension. A known submitter's public address matters when assessing authorship; anyone can anchor any public digest.

## EVM timestamp registry

`ScanRegistry` stores the first anchor for a hash, its submitter, time and reference. A copied/mempool transaction can win the first slot, so the UI and docs do not claim report ownership. It has no custody, upgrade admin, external calls or mutable references. The network's EVM admission uses a PQC-authorised window; the EVM transaction itself is classical. Contract-level PQC validation is provided by the separate registry below.

## PQC attestation registry

`PqcReportRegistry` binds signatures to `QoreScanAttestation:v1`, chain id, verifying contract, owner, report hash, per-owner nonce and deadline. It reads the current ML-DSA-87 key from chain key-status precompile, requires proof of possession and exact key/signature sizes, and verifies the exact message with the PQC precompile. Missing code/empty data, failing calls, wrong algorithm, unproven key, malformed proof, altered report, stale nonce, expiry and cross-contract replay are rejected.

Anyone can relay a proof without changing the named owner. Storage is keyed by owner and digest, so another owner cannot occupy or overwrite that slot. Nonces advance only on successful attestations. No ETH/QOR value is accepted or held. Current-key lookup means rotated-away keys cannot make subsequent proofs. Already-recorded attestations retain their historical meaning. The code has not undergone an independent audit.

Local Solidity policy tests inject **non-cryptographic mock precompiles** into the simulated chain. They test message binding and state transitions, not QoreChain consensus or ML-DSA mathematics. A separate real SDK test exercises actual ML-DSA-87 valid/tampered messages and signatures. Live testnet verification remains distinct evidence and must be recorded explicitly.

## Out of scope

Formal verification, comprehensive language parsing, dependency/bytecode analysis, TLS/validator scanning, automatic code rewriting, private GitHub access, custody, mainnet deployment, claims that quantum computers can currently break the keys, and certification of any project's security.
