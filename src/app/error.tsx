'use client'

export default function GlobalError({
    error,
    reset,
}: {
    error: Error & { digest?: string }
    reset: () => void
}) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-[#0B0F19] px-4">
            <div className="max-w-md w-full text-center">
                <div className="bg-white dark:bg-[#131B2F] rounded-3xl shadow-xl border border-gray-200 dark:border-white/5 p-10 overflow-hidden">
                    <div className="flex h-20 w-20 mx-auto items-center justify-center rounded-3xl bg-red-50 dark:bg-red-500/10 text-red-500 mb-6">
                        <span className="material-symbols-outlined text-5xl">error_outline</span>
                    </div>
                    <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white mb-3">
                        Something went wrong
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mb-8 leading-relaxed">
                        An unexpected error occurred. Please try again or go back to the home page.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <button
                            onClick={reset}
                            className="px-6 py-3 bg-primary hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-primary/25 transition-all flex items-center justify-center gap-2"
                        >
                            <span className="material-symbols-outlined text-xl">refresh</span>
                            Try Again
                        </button>
                        <a
                            href="/"
                            className="px-6 py-3 bg-white dark:bg-white/5 hover:bg-gray-50 dark:hover:bg-white/10 text-gray-700 dark:text-gray-300 font-semibold rounded-xl border border-gray-200 dark:border-white/10 transition-all flex items-center justify-center gap-2"
                        >
                            <span className="material-symbols-outlined text-xl">home</span>
                            Go Home
                        </a>
                    </div>
                </div>
            </div>
        </div>
    )
}
