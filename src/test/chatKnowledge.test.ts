import { describe, expect, it } from "vitest";
import { KNOWLEDGE } from "../../supabase/functions/chat/knowledge";

describe("NSUK Assist reference information", () => {
  it("includes the supplied Computer Science HOD", () => {
    expect(KNOWLEDGE).toContain("Computer Science HOD: Professor Benjamin Adeni");
  });

  it("marks the reported 2026/2027 deadline as elapsed without guessing current status", () => {
    expect(KNOWLEDGE).toContain("30 September 2026");
    expect(KNOWLEDGE).toContain("That date has passed as of 1 December 2026");
    expect(KNOWLEDGE).toContain("do not infer whether an extension was granted");
  });

  it("uses the official staff directory without claiming live access", () => {
    expect(KNOWLEDGE).toContain("https://staff.nsuk.edu.ng/");
    expect(KNOWLEDGE).toContain("Teaching, Senior Non-Teaching, and Junior Non-Teaching");
    expect(KNOWLEDGE).toContain("Do not claim to have checked the live directory during a reply");
    expect(KNOWLEDGE).toContain("preferred source for current staff directory details");
  });
});