import dns from 'node:dns';
import mongoose from 'mongoose';

async function connectWith(uri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 15000,
  });
  console.log(`MongoDB connected: ${mongoose.connection.name}`);
  return mongoose.connection;
}

export async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) {
    throw new Error('MONGO_URI is not set. Copy server/.env.example to server/.env and add your connection string.');
  }

  try {
    return await connectWith(uri);
  } catch (error) {
    const dnsProblem =
      uri.startsWith('mongodb+srv://') &&
      /querySrv|ECONNREFUSED|ETIMEOUT|ESERVFAIL/.test(`${error.code || ''} ${error.message || ''}`);

    if (!dnsProblem) throw error;

    // Some local routers and VPN DNS servers refuse SRV queries. Retry once with public resolvers.
    const servers = (process.env.DNS_SERVERS || '1.1.1.1,8.8.8.8,9.9.9.9,8.8.4.4')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
    console.warn(`SRV lookup failed (${error.code || 'DNS error'}). Retrying with DNS servers: ${servers.join(', ')}`);
    dns.setServers(servers);

    try {
      return await connectWith(uri);
    } catch (retryError) {
      await mongoose.disconnect().catch(() => {});
      throw retryError;
    }
  }
}
