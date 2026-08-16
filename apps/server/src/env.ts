const env = {
    PORT: Number(process.env.PORT) || 8000,
    NODE_ENV: process.env.NODE_ENV || "development",
    ORIGIN: process.env.ORIGIN,
    JWT_SECRET: process.env.JWT_SECRET || "this-is-just-a-random-secret",
    ACCESS_TOKEN_TTL: 15 * 60,
    REFRESH_TOKEN_TTL: 7 * 24 * 60 * 60,
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET
}

export default env;