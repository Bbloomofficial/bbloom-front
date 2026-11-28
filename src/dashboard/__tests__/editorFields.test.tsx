import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FieldList } from "../editor/fields";
import { editorStrings } from "../editor/strings";
import type { FieldSchema } from "../api/types";

/**
 * The editor's fields once showed their name in a span tied to nothing, so a
 * screen reader announced every box without a name. These pin the name, and
 * the hint, to the control they describe.
 */

const ctx = {
  t: editorStrings("en"),
  uiLang: "en" as const,
  editLang: "en" as const,
  languages: ["en" as const],
  siteId: "s1",
  token: "t",
  requestImage: async () => null,
  pendingUrl: () => null,
};

function renderFields(fields: FieldSchema[]) {
  render(<FieldList fields={fields} content={{}} onChange={() => {}} ctx={ctx} />);
}

describe("editor fields", () => {
  it("names each native control by its label", () => {
    renderFields([
      { key: "title", type: "text", label: { en: "Title" } },
      { key: "about", type: "textarea", label: { en: "About" } },
      { key: "seats", type: "number", label: { en: "Seats" } },
      { key: "style", type: "select", label: { en: "Style" }, options: ["a", "b"] },
      { key: "site", type: "link", label: { en: "Website" } },
    ]);
    expect(screen.getByLabelText("Title").tagName).toBe("INPUT");
    expect(screen.getByLabelText("About").tagName).toBe("TEXTAREA");
    expect(screen.getByLabelText("Seats")).toHaveAttribute("type", "number");
    expect(screen.getByLabelText("Style").tagName).toBe("SELECT");
    expect(screen.getByLabelText("Website")).toHaveAttribute("type", "url");
  });

  it("describes a control by its hint", () => {
    renderFields([{ key: "title", type: "text", label: { en: "Title" }, hint: { en: "Shown at the top" } }]);
    expect(screen.getByLabelText("Title")).toHaveAccessibleDescription("Shown at the top");
  });

  it("keeps spellcheck on for text and off for web addresses", () => {
    renderFields([
      { key: "title", type: "text", label: { en: "Title" } },
      { key: "site", type: "link", label: { en: "Website" } },
    ]);
    expect(screen.getByLabelText("Title")).not.toHaveAttribute("spellcheck");
    expect(screen.getByLabelText("Website")).toHaveAttribute("spellcheck", "false");
  });
});
