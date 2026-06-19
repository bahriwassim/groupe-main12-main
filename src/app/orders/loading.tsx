import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <Skeleton className="h-10 w-[200px]" />
                <Skeleton className="h-10 w-[150px]" />
            </div>
            <div className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-4 p-4 bg-muted/50 rounded-lg">
                    <Skeleton className="h-10 flex-1" />
                    <Skeleton className="h-10 w-[180px]" />
                    <Skeleton className="h-10 w-[180px]" />
                </div>
                <div className="border rounded-lg overflow-hidden bg-card">
                    <div className="p-4 space-y-4">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <div key={i} className="flex items-center justify-between py-4 border-b last:border-0">
                                <div className="space-y-2">
                                    <Skeleton className="h-4 w-[100px]" />
                                    <Skeleton className="h-4 w-[200px]" />
                                </div>
                                <div className="flex gap-2">
                                    <Skeleton className="h-6 w-[80px]" />
                                    <Skeleton className="h-6 w-[80px]" />
                                </div>
                                <Skeleton className="h-6 w-[100px]" />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}
