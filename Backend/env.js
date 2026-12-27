// Loaded first by every entry point so that .env is read from this folder,
// no matter which directory `node` was started from.
import dotenv from "dotenv";
import { fileURLToPath } from "url";

dotenv.config({ path: fileURLToPath(new URL(".env", import.meta.url)) });
