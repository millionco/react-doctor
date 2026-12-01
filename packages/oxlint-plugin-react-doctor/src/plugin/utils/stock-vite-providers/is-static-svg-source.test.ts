import { describe, expect, it } from "vite-plus/test";
import { isStaticSvgSource } from "./is-static-svg-source.js";

describe("isStaticSvgSource", () => {
  it("accepts ordinary XML comments around and between geometry", () => {
    expect(
      isStaticSvgSource(
        "icon.svg",
        '<?xml version="1.0"?><!-- before --><svg><path d="M0 0"/><!-- inside --><g/></svg><!-- after -->',
      ),
    ).toBe(true);
  });

  it.each([
    "<svg><!-- unclosed </svg>",
    "<svg><!-- invalid -- content --></svg>",
    "<svg><!-- invalid ---></svg>",
    '<svg><path <!-- inside a tag --> d="M0 0"/></svg>',
    '<svg><path d="M0 <!-- inside an attribute --> 0"/></svg>',
    "<s<!-- inside a tag name -->vg/>",
  ])("rejects malformed XML comments in %s", (source) => {
    expect(isStaticSvgSource("icon.svg", source)).toBe(false);
  });
});
