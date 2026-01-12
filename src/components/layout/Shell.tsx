'use client';

import * as React from 'react';

interface ShellProps {
    children: React.ReactNode;
}

export function Shell({ children }: ShellProps) {
    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            {/* Header */}
            <div className="h-14 bg-white border-b border-gray-200 flex items-center px-4 md:px-6 sticky top-0 z-50">
                <span className="font-semibold text-lg tracking-tight">Availability Emailer</span>
            </div>

            {/* Main Content */}
            <main className="flex-1 min-w-0">
                <div className="max-w-7xl mx-auto p-4 md:p-8 lg:p-12">
                    {children}
                </div>
            </main>
        </div>
    );
}
