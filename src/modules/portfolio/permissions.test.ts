import { describe, expect, it } from "vitest";
import { resolvePortfolioActionPermissions } from "./permissions";

describe("portfolio action permissions", () => {
  it("does not let the demo role preview grant actions the account lacks", () => {
    expect(
      resolvePortfolioActionPermissions(
        "teacher",
        { canAddEvidence: false, canVerifyEvidence: false },
        true,
      ),
    ).toEqual({ canAddEvidence: false, canVerifyEvidence: false });
  });

  it("lets a preview restrict assigned permissions without changing them", () => {
    const assigned = { canAddEvidence: true, canVerifyEvidence: true };

    expect(resolvePortfolioActionPermissions("parent", assigned, true)).toEqual({
      canAddEvidence: false,
      canVerifyEvidence: false,
    });
    expect(resolvePortfolioActionPermissions("teacher", assigned, true)).toEqual({
      canAddEvidence: true,
      canVerifyEvidence: true,
    });
    expect(resolvePortfolioActionPermissions("parent", assigned, false)).toEqual(
      assigned,
    );
  });
});
