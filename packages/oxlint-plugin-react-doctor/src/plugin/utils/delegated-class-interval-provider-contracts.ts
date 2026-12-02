import type { StockPackageContract } from "./stock-vite-providers/resolve-stock-physical-entry.js";

const REACT = {
  packageName: "react",
  version: "18.3.1",
  files: {
    "package.json": "d4e68a5c96babb20cad1daafea8b78822eae45b341552cf5418d06a5304fa64c",
    "index.js": "a216c390bf956cbb906c66d29fdb2e2ad6999464a5ca83e476533a6f25ad0ef3",
    "cjs/react.development.js": "1ff3a1d9861a87984329584fa1172aea920855d79eb57dae0d1cebe54093d7e3",
    "cjs/react.production.min.js":
      "4b35e378f469c4f492c7514bb106b5833746dbbae80496bd4aa9acc6e9ac4b42",
  },
} satisfies StockPackageContract;

const REACT_DOM = {
  packageName: "react-dom",
  version: "18.3.1",
  files: {
    "package.json": "d2f29e31bd48b833e48cd7bbf41f192e8ee4ff8da249fdbe10d4ac4114b8b12e",
    "client.js": "a510041dfc40d69b3aa574e5e111864186c711fbeb3db41aa2f27196b27c429f",
    "index.js": "f26fcb81b5d1dc32c6edea34645c75b60d259916293d3208c8be48ac33e882e4",
    "cjs/react-dom.development.js":
      "1459b808bc6991de5a1ec3a86d8beee32dbb6c14282cf13f84e00dfebfbdc025",
    "cjs/react-dom.production.min.js":
      "cbf7fe6b9726ee65f8bcd5715289cc5161c8dacf74d0b8aaa0d29412516f5f47",
  },
} satisfies StockPackageContract;

const SCHEDULER = {
  packageName: "scheduler",
  version: "0.23.2",
  files: {
    "package.json": "0893643a24576d727174e639586b8833a53f2a7b4a2199a719b9cfcebe9bae88",
    "index.js": "b413b3aac7bd209fd82cbe2241fda1467558daaef830744f45ed8396fac9185e",
    "cjs/scheduler.development.js":
      "22e3d959dc9f9cd59fca4e1fc95fecb9fde4d2cb8ecadbd279137ada995983ac",
    "cjs/scheduler.production.min.js":
      "f6cb8cf42696980c702f6b879417ab8bd489660485eb012b46f67e92e18a78ee",
  },
} satisfies StockPackageContract;

export { REACT, REACT_DOM, SCHEDULER };
