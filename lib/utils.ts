import { createCn } from "cn/config";

/**
 * Merges class names. It is told about our own type sizes (see globals.css),
 * or it would take `text-body` for a colour and drop a button's text colour.
 */
export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [{ text: ["display", "slide", "slide-point", "h1", "h2", "body", "small"] }],
      shadow: [{ shadow: ["lift"] }],
    },
  },
});
