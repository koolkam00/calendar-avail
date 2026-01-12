'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Shell } from '@/components/layout/Shell';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Settings } from 'lucide-react';
import { CalendarContainer } from '@/components/calendar';

// --- Constants & Types ---

const DAYS_OF_WEEK = [
    { id: 0, name: 'Sunday', short: 'Sun' },
    { id: 1, name: 'Monday', short: 'Mon' },
    { id: 2, name: 'Tuesday', short: 'Tue' },
    { id: 3, name: 'Wednesday', short: 'Wed' },
    { id: 4, name: 'Thursday', short: 'Thu' },
    { id: 5, name: 'Friday', short: 'Fri' },
    { id: 6, name: 'Saturday', short: 'Sat' },
];

const COMMON_TIMEZONES = [
    { value: 'America/New_York', label: 'Eastern Time (ET)' },
    { value: 'America/Chicago', label: 'Central Time (CT)' },
    { value: 'America/Denver', label: 'Mountain Time (MT)' },
    { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
    { value: 'Europe/London', label: 'London (GMT/BST)' },
    { value: 'Europe/Paris', label: 'Central European Time' },
    { value: 'Asia/Tokyo', label: 'Japan Standard Time' },
    { value: 'Australia/Sydney', label: 'Sydney (AEST)' },
];

// Use static defaults to avoid hydration mismatch
// Browser timezone will be detected after mount if no saved preference
const DEFAULT_SETTINGS = {
    workStart: '09:00',
    workEnd: '17:00',
    workDays: [1, 2, 3, 4, 5],
    defaultDuration: 60,
    daysAhead: 14,
    timezone: 'America/New_York',
    slotIncrement: 30,
};

// --- Main Component ---

export default function DashboardPage() {
    // Settings State
    const [loadingSettings, setLoadingSettings] = useState(true);
    const [saved, setSaved] = useState(false);

    const [workStart, setWorkStart] = useState(DEFAULT_SETTINGS.workStart);
    const [workEnd, setWorkEnd] = useState(DEFAULT_SETTINGS.workEnd);
    const [workDays, setWorkDays] = useState<number[]>(DEFAULT_SETTINGS.workDays);
    const [defaultDuration, setDefaultDuration] = useState(DEFAULT_SETTINGS.defaultDuration);
    const [daysAhead, setDaysAhead] = useState(DEFAULT_SETTINGS.daysAhead);
    const [timezone, setTimezone] = useState(DEFAULT_SETTINGS.timezone);
    const [slotIncrement, setSlotIncrement] = useState(DEFAULT_SETTINGS.slotIncrement);

    // Track if initial load is complete (to avoid saving on mount)
    const isInitialLoad = useRef(true);

    // Load Settings
    useEffect(() => {
        const loadSettings = async () => {
            try {
                const response = await fetch('/api/settings');
                if (response.ok) {
                    const data = await response.json();
                    if (data.workStart) setWorkStart(data.workStart);
                    if (data.workEnd) setWorkEnd(data.workEnd);
                    if (data.workDays) {
                        const parsed = typeof data.workDays === 'string' ? JSON.parse(data.workDays) : data.workDays;
                        setWorkDays(parsed);
                    }
                    if (data.timezone) setTimezone(data.timezone);
                    if (data.defaultDuration) {
                        setDefaultDuration(data.defaultDuration);
                    }
                    if (data.daysAhead) {
                        setDaysAhead(data.daysAhead);
                    }
                    if (data.slotIncrement) setSlotIncrement(data.slotIncrement);
                }
            } catch (error) {
                console.error('Failed to load settings:', error);
            } finally {
                setLoadingSettings(false);
            }
        };
        loadSettings();
    }, []);

    // Auto-save settings with debounce
    useEffect(() => {
        // Skip during initial load
        if (loadingSettings) return;

        // Skip the first render after load
        if (isInitialLoad.current) {
            isInitialLoad.current = false;
            return;
        }

        const timeoutId = setTimeout(async () => {
            try {
                const response = await fetch('/api/settings', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        workStart, workEnd, workDays, timezone,
                        defaultDuration, daysAhead, slotIncrement,
                    }),
                });

                if (response.ok) {
                    setSaved(true);
                    setTimeout(() => setSaved(false), 1500);
                }
            } catch (error) {
                console.error('Failed to save settings:', error);
            }
        }, 500);

        return () => clearTimeout(timeoutId);
    }, [workStart, workEnd, workDays, timezone, defaultDuration, daysAhead, slotIncrement, loadingSettings]);

    // Handlers - Settings
    const toggleDay = useCallback((dayId: number) => {
        setWorkDays((prev) =>
            prev.includes(dayId) ? prev.filter((d) => d !== dayId) : [...prev, dayId].sort((a, b) => a - b)
        );
    }, []);

    if (loadingSettings) {
        return (
            <Shell>
                <div className="flex items-center justify-center p-12">
                    <div className="animate-pulse text-gray-400">Loading configuration...</div>
                </div>
            </Shell>
        );
    }

    return (
        <Shell>
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
                        <p className="text-gray-500">Manage your availability and generate email snippets.</p>
                    </div>
                    {saved && <Badge variant="success" className="animate-in fade-in zoom-in">Settings Saved</Badge>}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* LEFT COLUMN: Settings */}
                    <div className="lg:col-span-1 space-y-6">
                        <Card className="h-fit">
                            <CardHeader className="pb-3">
                                <div className="flex items-center gap-2 text-brand-700">
                                    <Settings className="h-4 w-4" />
                                    <CardTitle className="text-base">Configuration</CardTitle>
                                </div>
                                <CardDescription>
                                    Define your standard working hours.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-5">
                                {/* Working Days */}
                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Schedule</label>
                                    <div className="flex flex-wrap gap-1.5">
                                        {DAYS_OF_WEEK.map((day) => {
                                            const isSelected = workDays.includes(day.id);
                                            return (
                                                <button
                                                    key={day.id}
                                                    type="button"
                                                    onClick={() => toggleDay(day.id)}
                                                    className={`h-8 px-2.5 rounded-md text-xs font-semibold transition-all ${isSelected
                                                            ? 'bg-gray-900 text-white shadow-sm'
                                                            : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                                                        }`}
                                                >
                                                    {day.short}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Hours */}
                                <div className="grid grid-cols-2 gap-3">
                                    <Input
                                        label="Start Time"
                                        type="time"
                                        value={workStart}
                                        onChange={(e) => setWorkStart(e.target.value)}
                                        className="text-center"
                                    />
                                    <Input
                                        label="End Time"
                                        type="time"
                                        value={workEnd}
                                        onChange={(e) => setWorkEnd(e.target.value)}
                                        className="text-center"
                                    />
                                </div>

                                {/* Timezone */}
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Timezone</label>
                                    <select
                                        value={timezone}
                                        onChange={(e) => setTimezone(e.target.value)}
                                        className="w-full h-9 px-2 rounded-md border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/10 focus:border-brand-500"
                                    >
                                        {COMMON_TIMEZONES.map((tz) => (
                                            <option key={tz.value} value={tz.value}>
                                                {tz.label}
                                            </option>
                                        ))}
                                        {!COMMON_TIMEZONES.find((tz) => tz.value === timezone) && (
                                            <option value={timezone}>{timezone}</option>
                                        )}
                                    </select>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Defaults Card */}
                        <Card className="h-fit">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base text-gray-700">Defaults</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                        <label className="text-xs font-medium text-gray-500">Duration</label>
                                        <select
                                            value={defaultDuration}
                                            onChange={(e) => setDefaultDuration(Number(e.target.value))}
                                            className="w-full h-9 px-2 rounded-md border border-gray-200 bg-white text-sm"
                                        >
                                            <option value={15}>15m</option>
                                            <option value={30}>30m</option>
                                            <option value={60}>1h</option>
                                        </select>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-medium text-gray-500">Lookahead</label>
                                        <select
                                            value={daysAhead}
                                            onChange={(e) => setDaysAhead(Number(e.target.value))}
                                            className="w-full h-9 px-2 rounded-md border border-gray-200 bg-white text-sm"
                                        >
                                            <option value={7}>1 week</option>
                                            <option value={14}>2 weeks</option>
                                        </select>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* RIGHT COLUMN: Calendar */}
                    <div className="lg:col-span-2">
                        <CalendarContainer
                            timezone={timezone}
                            workStart={workStart}
                            workEnd={workEnd}
                            workDays={workDays}
                            daysAhead={daysAhead}
                            defaultDuration={defaultDuration}
                        />
                    </div>
                </div>
            </div>
        </Shell>
    );
}
