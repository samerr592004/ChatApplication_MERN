import api from "@/lib/api"
import type { Conversation, Message, User } from "@/types/api"
import type { Login, Register, UpdateProfile } from "@/types/auth"

/** Every backend call the UI makes, in one place. */

type Envelope<T> = { success: boolean; status: number; data: T; message: string }

const unwrap = <T,>(res: { data: Envelope<T> }) => res.data.data

/* ------------------------------------------------------------------ auth */

export const authApi = {
    /** POST /api/auth/ */
    register: (body: Register) => api.post<Envelope<User>>("/auth/", body).then(unwrap),
    /** POST /api/auth/login */
    login: (body: Login) => api.post<Envelope<User>>("/auth/login", body).then(unwrap),
    /** POST /api/auth/logout */
    logout: () => api.post("/auth/logout").then(() => undefined),
}

/* ------------------------------------------------------------------ user */

export const userApi = {
    /** GET /api/user/ */
    me: () => api.get<Envelope<User>>("/user/").then(unwrap),
    /** GET /api/user/:id */
    byId: (id: string) => api.get<Envelope<User>>(`/user/${id}`).then(unwrap),
    /** GET /api/user/search?q= */
    search: (q: string, signal?: AbortSignal) =>
        api.get<Envelope<User[]>>("/user/search", { params: { q }, signal }).then(unwrap),
    /** PATCH /api/user/ */
    updateProfile: (body: UpdateProfile) =>
        api.patch<Envelope<User>>("/user/", body).then(unwrap),
    /** POST /api/user/upload/avatar (multipart, field name: `file`) */
    uploadAvatar: (file: File) => {
        const form = new FormData()
        form.append("file", file)
        return api
            .post<Envelope<User>>("/user/upload/avatar", form, {
                headers: { "Content-Type": "multipart/form-data" },
            })
            .then(unwrap)
    },
}

/* --------------------------------------------------------------- message */

export const messageApi = {
    /** GET /api/message/conversations */
    conversations: (signal?: AbortSignal) =>
        api.get<Envelope<Conversation[]>>("/message/conversations", { signal }).then(unwrap),
    /** GET /api/message/thread/:userId?limit=&before= */
    thread: (userId: string, params?: { limit?: number; before?: string }, signal?: AbortSignal) =>
        api.get<Envelope<Message[]>>(`/message/thread/${userId}`, { params, signal }).then(unwrap),
    /** POST /api/message/thread/:userId */
    send: (userId: string, body: { content?: string; attachmentUrl?: string }) =>
        api.post<Envelope<Message>>(`/message/thread/${userId}`, body).then(unwrap),
    /** POST /api/message/upload/attachment (multipart) */
    uploadAttachment: (file: File) => {
        const form = new FormData()
        form.append("file", file)
        return api
            .post<Envelope<{ url: string }>>("/message/upload/attachment", form, {
                headers: { "Content-Type": "multipart/form-data" },
            })
            .then(unwrap)
    },
    /** PATCH /api/message/thread/:userId/read */
    markRead: (userId: string) =>
        api.patch(`/message/thread/${userId}/read`, {}).then(() => undefined),
    /** DELETE /api/message/:id */
    remove: (id: string) => api.delete(`/message/${id}`).then(() => undefined),
}
