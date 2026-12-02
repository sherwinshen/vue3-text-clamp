import { cp, copyFile } from "node:fs/promises";
await cp(new URL("./types/", import.meta.url), new URL("../lib/types/", import.meta.url), { recursive: true });
await copyFile(new URL("../lib/types/index.d.ts", import.meta.url), new URL("../lib/types/index.d.cts", import.meta.url));
