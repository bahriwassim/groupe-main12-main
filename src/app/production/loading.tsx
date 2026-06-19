import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
    return (
        <div className="flex-1 space-y-8 p-6 md:p-8 bg-gradient-to-br from-gray-50 via-white to-gray-50/30">
            <Skeleton className="h-[120px] w-full rounded-2xl" />
            <div className="grid md:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <div className="grid gap-4 md:grid-cols-2">
                        <Skeleton className="h-[100px] w-full rounded-lg" />
                        <Skeleton className="h-[100px] w-full rounded-lg" />
                    </div>
                    <div className="rounded-lg border bg-card p-6 space-y-4">
                        <Skeleton className="h-6 w-[200px]" />
                        <div className="space-y-2">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <Skeleton key={i} className="h-12 w-full" />
                            ))}
                        </div>
                    </div>
                </div>
                <div className="rounded-lg border bg-card p-6 space-y-4">
                    <div className="flex justify-between">
                        <Skeleton className="h-6 w-[250px]" />
                        <Skeleton className="h-10 w-[100px]" />
                    </div>
                    <Skeleton className="h-[300px] w-full" />
                </div>
            </div>
        </div>
    )
}
