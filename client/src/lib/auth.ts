
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error("MONGODB_URI is required");
}

const globalForMongo = globalThis as typeof globalThis & {
  bechedawMongoClient?: MongoClient;
};

const client =
  process.env.NODE_ENV === "production"
    ? new MongoClient(uri)
    : (globalForMongo.bechedawMongoClient ??= new MongoClient(uri));

const database = client.db(process.env.DB_NAME ?? "bechedaw");

export const auth = betterAuth({
  database: mongodbAdapter(database),
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  secret: process.env.BETTER_AUTH_SECRET,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: true,
        defaultValue: "user",
        input: false,
      },
      sellerStatus: {
        type: "string",
        required: true,
        defaultValue: "none",
        input: false,
      },
      isBanned: {
        type: "boolean",
        required: true,
        defaultValue: false,
        input: false,
      },
    },
  },
  plugins: [jwt()],
});
