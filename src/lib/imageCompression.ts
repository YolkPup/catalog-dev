/**
 * Client-side image compression using Canvas API.
 * Resizes large images and compresses to JPEG to save bandwidth and storage.
 */

const MAX_DIMENSION = 1200
const JPEG_QUALITY = 0.8
const CLASSIFIER_SUPPORTED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'])

export async function compressImage(file: File): Promise<File> {
    const isClassifierSupported = CLASSIFIER_SUPPORTED_TYPES.has(file.type.toLowerCase())

    // Skip only when the file is both small and already accepted by OpenAI vision.
    if (file.size < 500 * 1024 && isClassifierSupported) {
        return file
    }

    return new Promise((resolve, reject) => {
        const img = new Image()
        const url = URL.createObjectURL(file)

        img.onload = () => {
            URL.revokeObjectURL(url)

            let { width, height } = img

            // Calculate new dimensions maintaining aspect ratio
            if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
                if (width > height) {
                    height = Math.round((height * MAX_DIMENSION) / width)
                    width = MAX_DIMENSION
                } else {
                    width = Math.round((width * MAX_DIMENSION) / height)
                    height = MAX_DIMENSION
                }
            }

            // Draw to canvas at new size
            const canvas = document.createElement('canvas')
            canvas.width = width
            canvas.height = height
            const ctx = canvas.getContext('2d')

            if (!ctx) {
                resolve(file) // Fallback to original if canvas fails
                return
            }

            ctx.drawImage(img, 0, 0, width, height)

            // Convert to JPEG blob
            canvas.toBlob(
                (blob) => {
                    if (!blob) {
                        resolve(file)
                        return
                    }

                    // Generate filename with .jpg extension
                    const baseName = file.name.replace(/\.[^.]+$/, '')
                    const compressedFile = new File(
                        [blob],
                        `${baseName}.jpg`,
                        { type: 'image/jpeg' }
                    )

                    console.log(
                        `Image compressed: ${(file.size / 1024).toFixed(0)}KB → ${(compressedFile.size / 1024).toFixed(0)}KB (${Math.round((1 - compressedFile.size / file.size) * 100)}% reduction)`
                    )

                    resolve(compressedFile)
                },
                'image/jpeg',
                JPEG_QUALITY
            )
        }

        img.onerror = () => {
            URL.revokeObjectURL(url)
            reject(new Error('Unsupported image format. Please upload a JPEG, PNG, WebP, or take a new photo.'))
        }

        img.src = url
    })
}
