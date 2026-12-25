import { Db, MongoClient } from "mongodb";
import { env } from "./env";
let database: Db;
export async function connectDatabase(): Promise<Db> {
  if (database) return database;
  const client = new MongoClient(env.MONGODB_URI);
  await client.connect();
  database = client.db(env.DB_NAME);
  await Promise.all([
    database.collection("users").createIndex({ email: 1 }, { unique: true }),
    database.collection("categories").createIndex({ name: 1 }, { unique: true }),
    database.collection("listings").createIndex({ status: 1, createdAt: -1 }),
    database.collection("listings").createIndex({ title: "text", description: "text" }),
    database.collection("orders").createIndex({ buyerId: 1, createdAt: -1 }),
    database.collection("orders").createIndex({ sellerId: 1, createdAt: -1 }),
    database.collection("payments").createIndex({ transactionId: 1 }, { unique: true, sparse: true }),
    database.collection("reviews").createIndex({ orderId: 1 }, { unique: true }),
    database.collection("sellerApplications").createIndex({ userId: 1, status: 1 })
  ]);
  return database;
}
export function getDatabase(): Db {
  if (!database) throw new Error("Database has not been connected");
  return database;
}
