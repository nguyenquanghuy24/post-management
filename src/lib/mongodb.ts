import { MongoClient, type Db } from "mongodb";

const uri = process.env.MONGODB_URI;
if (!uri) {
  throw new Error("MONGODB_URI chưa được cấu hình.");
}

const globalForMongo = globalThis as typeof globalThis & {
  mongoClient?: MongoClient;
  mongoDbPromise?: Promise<Db>;
};

const client = globalForMongo.mongoClient ?? new MongoClient(uri);
if (process.env.NODE_ENV !== "production") {
  globalForMongo.mongoClient = client;
}

export function getDatabase() {
  if (!globalForMongo.mongoDbPromise) {
    globalForMongo.mongoDbPromise = client
      .connect()
      .then((connectedClient) =>
        connectedClient.db(process.env.MONGODB_DB || "post-management"),
      );
  }
  return globalForMongo.mongoDbPromise;
}
