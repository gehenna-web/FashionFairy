import { copyFileSync } from "node:fs";

copyFileSync(new URL("../../shop/static/app/index.html", import.meta.url),
  new URL("../../shop/templates/index.html", import.meta.url));
