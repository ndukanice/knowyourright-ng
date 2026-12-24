import { describe, expect, it } from "vitest";
import { makePdf } from "@/test/make-pdf";
import { cleanPageText, extractPages } from "./pdf";

describe("cleanPageText", () => {
  it("collapses spaces but keeps line breaks", () => {
    expect(cleanPageText("  33.   Right  \n to   life \n\n\n\nnext ")).toBe(
      "33. Right\nto life\n\nnext",
    );
  });
});

describe("extractPages", () => {
  it("returns one entry per page, in order", async () => {
    const pages = await extractPages(makePdf(["Page one", "", "Page three"]));
    expect(pages).toEqual(["Page one", "", "Page three"]);
  });
});
