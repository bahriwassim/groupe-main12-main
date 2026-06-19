'use client'

import * as React from 'react'
import { Check, Circle, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface Step {
    id: string
    title: string
    description?: string
    status: 'pending' | 'current' | 'completed' | 'error'
    icon?: React.ReactNode
}

interface VerticalStepperProps {
    steps: Step[]
    activeStepIndex: number
    className?: string
}

export function VerticalStepper({ steps, activeStepIndex, className }: VerticalStepperProps) {
    return (
        <div className={cn("space-y-0", className)}>
            {steps.map((step, index) => {
                const isLast = index === steps.length - 1
                const isCompleted = index < activeStepIndex || step.status === 'completed'
                const isCurrent = index === activeStepIndex
                const isPending = index > activeStepIndex

                return (
                    <div key={step.id} className="relative flex gap-4 min-h-[60px]">
                        {/* Line and Circle */}
                        <div className="relative flex flex-col items-center">
                            <div
                                className={cn(
                                    "flex h-8 w-8 items-center justify-center rounded-full border-2 transition-colors duration-200 z-10 bg-background",
                                    isCompleted ? "bg-primary border-primary text-primary-foreground" :
                                        isCurrent ? "border-primary text-primary" :
                                            "border-muted text-muted-foreground"
                                )}
                            >
                                {isCompleted ? (
                                    <Check className="h-4 w-4" />
                                ) : step.icon ? (
                                    step.icon
                                ) : isCurrent ? (
                                    step.status === 'error' ? (
                                        <span className="font-bold">!</span>
                                    ) : (
                                        <div className="h-2 w-2 rounded-full bg-primary" />
                                    )
                                ) : (
                                    <span className="text-xs font-medium">{index + 1}</span>
                                )}
                            </div>

                            {!isLast && (
                                <div
                                    className={cn(
                                        "absolute top-8 left-1/2 -translate-x-1/2 w-0.5 h-full -mb-8 transition-colors duration-200",
                                        isCompleted ? "bg-primary" : "bg-muted"
                                    )}
                                />
                            )}
                        </div>

                        {/* Content */}
                        <div className={cn(
                            "flex flex-col pb-8 pt-1",
                            isPending ? "opacity-50" : "opacity-100"
                        )}>
                            <span className={cn(
                                "text-sm font-semibold transition-colors duration-200",
                                isCurrent ? "text-primary" : "text-foreground"
                            )}>
                                {step.title}
                            </span>
                            {step.description && (
                                <span className="text-xs text-muted-foreground mt-0.5">
                                    {step.description}
                                </span>
                            )}
                        </div>
                    </div>
                )
            })}
        </div>
    )
}
