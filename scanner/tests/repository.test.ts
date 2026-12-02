import { describe, it, expect } from "vitest";
import { parseGitHubUrl, scanRepository } from "../../web/lib/repository.js";
import { readJson } from "../../web/lib/http.js";
const commit = "a".repeat(40);
function fixture(
  options: { truncated?: boolean; private?: boolean; failed?: boolean } = {},
) {
  const calls: string[] = [];
  const fetcher = async (input: string | URL | Request) => {
    const url = String(input);
    calls.push(url);
    if (url.includes("raw.githubusercontent.com"))
      return new Response(
        options.failed && url.endsWith("b.sol")
          ? "error"
          : "ecrecover(h,v,r,s);",
        { status: options.failed && url.endsWith("b.sol") ? 500 : 200 },
      );
    if (url.includes("/commits/")) return Response.json({ sha: commit });
    if (url.includes("/git/trees/"))
      return Response.json({
        truncated: options.truncated,
        tree: [
          { type: "blob", path: "a.sol", size: 50 },
          { type: "blob", path: "b.sol", size: 50 },
        ],
      });
    return Response.json({
      private: options.private || false,
      default_branch: "feature/demo",
    });
  };
  return { calls, fetcher: fetcher as typeof fetch };
}
describe("Public repository evidence", () => {
  it("accepts repository roots and rejects arbitrary hosts, credentials and deep paths", () => {
    expect(parseGitHubUrl("https://github.com/user/repo.git")).toEqual({
      owner: "user",
      repo: "repo",
    });
    for (const url of [
      "http://github.com/u/r",
      "https://github.com.evil.test/u/r",
      "https://secret@github.com/u/r",
      "https://github.com/u/r/tree/main",
      "https://github.com/u/r?x=1",
    ])
      expect(() => parseGitHubUrl(url)).toThrow();
  });
  it("pins every file to a commit and discloses failed downloads", async () => {
    const { calls, fetcher } = fixture({ failed: true });
    const bundle = await scanRepository(
      "https://github.com/u/r",
      undefined,
      fetcher,
    );
    expect(bundle.report.source.commit).toBe(commit);
    expect(
      calls
        .filter((u) => u.includes("raw.githubusercontent.com"))
        .every((u) => u.includes(commit)),
    ).toBe(true);
    expect(bundle.report.result.coverage).toMatchObject({
      submitted: 2,
      scanned: 1,
      complete: false,
    });
    expect(bundle.report.result.coverage?.skipped[0].path).toBe("b.sol");
  });
  it("refuses truncated trees and private repositories", async () => {
    await expect(
      scanRepository(
        "https://github.com/u/r",
        undefined,
        fixture({ truncated: true }).fetcher,
      ),
    ).rejects.toThrow("truncated");
    await expect(
      scanRepository(
        "https://github.com/u/r",
        "token",
        fixture({ private: true }).fetcher,
      ),
    ).rejects.toThrow("Only public");
  });
  it("rejects malformed and oversized bodies before parsing", async () => {
    await expect(
      readJson(
        new Request("http://localhost", { method: "POST", body: "{bad" }),
      ),
    ).rejects.toThrow("Invalid JSON");
    await expect(
      readJson(
        new Request("http://localhost", {
          method: "POST",
          body: "a".repeat(100),
        }),
        50,
      ),
    ).rejects.toThrow("size");
  });
});
