'use client'

export default function DashboardError({
    error,
    reset,
}: {
    error: Error & { digest?: string }
    reset: () => void
}) {
    return (
        <div className="flex items-center justify-center min-h-[60vh] px-4">
            <div className="max-w-md w-full text-center">
                <div className="bg-white dark:bg-[#131B2F] rounded-3xl shadow-xl border border-gray-200 dark:border-white/5 p-10">
                    <div className="flex h-16 w-16 mx-auto items-center justify-center rounded-2xl bg-amber-50 dark:bg-amber-500/10 text-amber-500 mb-6">
                        <span className="material-symbols-outlined text-4xl">warning</span>
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                        Dashboard Error
                    </h2>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mb-6 leading-relaxed">
                        Something went wrong loading this section. Your data is safe — try refreshing.
                    </p>
                    <button
                        onClick={reset}
                        className="px-6 py-3 bg-primary hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-primary/25 transition-all flex items-center justify-center gap-2 mx-auto"
                    >
                        <span className="material-symbols-outlined text-xl">refresh</span>
                        Retry
                    </button>
                </div>
            </div>
        </div>
    )
}
