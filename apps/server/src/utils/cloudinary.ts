import { v2 as cloudinary, type UploadApiOptions, type UploadApiResponse } from "cloudinary";
import env from "../env";

cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET
})

export const uploadImage = (buffer: Buffer, options: UploadApiOptions): Promise<UploadApiResponse> => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { resource_type: "image", ...options },
            (error, result) => {
                if (error || !result) {
                    return reject(error ?? new Error("Cloudinary upload returned no result"))
                }
                resolve(result)
            }
        )
        stream.end(buffer)
    })
}

export default cloudinary