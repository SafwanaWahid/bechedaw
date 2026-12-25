import app from "./app";
import { connectDatabase } from "./config/database";
import { env } from "./config/env";
async function start() {
  await connectDatabase();
  app.listen(env.PORT, () => console.log(`Bechedaw API listening on ${env.PORT}`));
}
start().catch(error => { console.error("Server startup failed", error); process.exit(1); });
