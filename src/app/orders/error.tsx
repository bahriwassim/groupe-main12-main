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
                <h2 className="text-2xl font-bold tracking-tight">Une erreur est survenue !</h2>
                <p className="text-muted-foreground">
                    Nous n'avons pas pu charger les bons de commande.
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
