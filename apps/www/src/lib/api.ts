import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

export type ApiResponse<T = unknown> = {
    success: boolean
    status: number
    data: T
    message: string
}

export type ApiError = {
    success: false
    message: string
    error: unknown | null
}

const api = axios.create({
    baseURL: `${process.env.NEXT_PUBLIC_API_URL}/api`,
    timeout: 15000,
    withCredentials: true,
})

const NO_REFRESH_PATHS = ["/auth/", "/auth/login", "/auth/refresh", "/auth/logout"]

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean }
let refreshing: Promise<void> | null = null

const refreshTokens = () => {
    refreshing ??= api
        .post("/auth/refresh")
        .then(() => undefined)
        .finally(() => {
            refreshing = null
        })

    return refreshing
}

api.interceptors.response.use(
    (res) => res,
    async (err: AxiosError<ApiError>) => {
        const config = err.config as RetriableConfig | undefined

        const canRetry =
            err.response?.status === 401 &&
            config &&
            !config._retried &&
            !NO_REFRESH_PATHS.includes(config.url ?? "")

        if (!canRetry) return Promise.reject(err)

        config._retried = true

        try {
            await refreshTokens()
        } catch {
            return Promise.reject(err)
        }

        return api.request(config)
    }
)

export const getApiErrorMessage = (err: unknown, fallback = "Something went wrong") => {
    if (axios.isAxiosError<ApiError>(err)) {
        return err.response?.data?.message ?? err.message ?? fallback
    }
    return fallback
}

export default api
