const env = {
    PORT: Number(process.env.PORT) || 8000,
    NODE_ENV: process.env.NODE_ENV || "development",
    ORIGIN: process.env.ORIGIN,
    JWT_SECRET: process.env.JWT_SECRET || "this-is-just-a-random-secret",
}

export default env;