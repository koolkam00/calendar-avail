'use client';

import { useState, useMemo } from 'react';
import { Copy, Check, Mail } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { formatAvailabilityText } from '@/lib/calendar-view/utils';
import type { CandidateSlot } from '@/lib/calendar-view/types';

interface AvailabilitySummaryProps {
  slots: CandidateSlot[];
  timezone: string;
  daysAhead: number;
  selectedDuration: number;
  className?: string;
}

export function AvailabilitySummary({
  slots,
  timezone,
  daysAhead,
  selectedDuration,
  className,
}: AvailabilitySummaryProps) {
  const [copied, setCopied] = useState(false);

  const availabilityText = useMemo(
    () => formatAvailabilityText(slots, timezone, daysAhead, selectedDuration),
    [slots, timezone, daysAhead, selectedDuration]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(availabilityText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  if (slots.length === 0) {
    return null;
  }

  return (
    <Card className={cn('', className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-brand-700">
            <Mail className="h-4 w-4" />
            <CardTitle className="text-base">Copy Availability</CardTitle>
          </div>
          <Button
            onClick={handleCopy}
            variant={copied ? 'primary' : 'secondary'}
            size="sm"
            className="gap-2"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy to Clipboard
              </>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
          <pre className="whitespace-pre-wrap font-mono text-sm text-gray-800 leading-relaxed">
            {availabilityText}
          </pre>
        </div>
      </CardContent>
    </Card>
  );
}
