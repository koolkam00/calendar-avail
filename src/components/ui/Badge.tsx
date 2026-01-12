import * as React from 'react';
import { cn } from '@/lib/utils';

interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
    variant?: 'default' | 'secondary' | 'outline' | 'success' | 'destructive';
}

function Badge({ className, variant = 'default', ...props }: BadgeProps) {
    return (
        <div
            className={cn(
                'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
                {
                    'border-transparent bg-gray-900 text-white hover:bg-gray-800': variant === 'default',
                    'border-transparent bg-gray-100 text-gray-900 hover:bg-gray-200': variant === 'secondary',
                    'text-gray-950': variant === 'outline',
                    'border-transparent bg-emerald-50 text-emerald-700 hover:bg-emerald-100':
                        variant === 'success',
                    'border-transparent bg-red-50 text-red-700 hover:bg-red-100': variant === 'destructive',
                },
                className
            )}
            {...props}
        />
    );
}

export { Badge };
