'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'

export default function Error({
    error,
    reset,
}: {
    error: Error & { digest?: string }
    reset: () => void
}) {
    useEffect(() => {
        console.error(error)
    }, [error])

    return (
        <div className="flex h-[80vh] flex-col items-center justify-center space-y-4">
            <div className="space-y-2 text-center">
                <h2 className="text-2xl font-bold tracking-tight">Erreur de planification</h2>
                <p className="text-muted-foreground">
                    Impossible de charger le module de planification de production.
                </p>
            </div>
            <Button
                onClick={() => reset()}
                variant="outline"
            >
                Réessayer
            </Button>
        </div>
    )
}
