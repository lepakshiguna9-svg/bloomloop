// Public identifiers of the deployed BloomLoop backend (not secrets). Override per environment.
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "https://mtaj89tq0d.execute-api.ap-south-1.amazonaws.com").replace(/\/$/, "");
export const USER_POOL_ID = process.env.NEXT_PUBLIC_USER_POOL_ID ?? "ap-south-1_H5mSyEIl5";
export const USER_POOL_CLIENT_ID = process.env.NEXT_PUBLIC_USER_POOL_CLIENT_ID ?? "7s0s7kn85rakm9bmm67h9dp4c2";
