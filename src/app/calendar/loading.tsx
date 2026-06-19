import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <Skeleton className="h-10 w-[300px]" />
            </div>
            <div className="grid lg:grid-cols-2 gap-8 mt-6">
                <Skeleton className="h-[500px] w-full rounded-xl" />
                <div className="space-y-4">
                    <Skeleton className="h-[100px] w-full rounded-lg" />
                    <Skeleton className="h-[400px] w-full rounded-lg" />
                </div>
            </div>
        </div>
    )
}
