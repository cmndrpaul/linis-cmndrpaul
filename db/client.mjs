// Opens a connection for the db scripts. Normally plain Postgres.
// DB_OVER_WEBSOCKET=1 uses Neon's WebSocket driver, for places that only allow web traffic.
import pg from "pg";

export async function connect(connectionString) {
  let Client = pg.Client;
  if (process.env.DB_OVER_WEBSOCKET === "1") {
    const [neon, { default: WebSocket }, { HttpsProxyAgent }] = await Promise.all([
      import("@neondatabase/serverless"), import("ws"), import("https-proxy-agent"),
    ]);
    const proxy = process.env.HTTPS_PROXY;
    neon.neonConfig.webSocketConstructor = class extends WebSocket {
      constructor(url, protocols) { super(url, protocols, proxy ? { agent: new HttpsProxyAgent(proxy) } : {}); }
    };
    Client = neon.Client;
  }
  const db = new Client({ connectionString });
  await db.connect();
  return db;
}
