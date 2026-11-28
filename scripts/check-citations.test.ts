import { describe, expect, it } from "vitest";
import { alertCitationIds, checkCitations } from "./check-citations";

describe("citation coverage", () => {
  it("extracts alert citation ids from source", () => {
    expect(alertCitationIds(`a: { citationIds: ["x", "y"] }, b: { citationIds: [] }`)).toEqual(["x", "y"]);
  });
  it("every citation the app can show exists in reference.v1.json", () => {
    expect(checkCitations({ strict: false }).errors).toEqual([]);
  });
});
