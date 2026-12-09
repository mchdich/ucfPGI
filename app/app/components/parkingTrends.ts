export const garages = ["A", "B", "C", "D", "G", "H", "I"] as const;
export type GarageSelection = "All" | (typeof garages)[number];
export type TrendPeriod = "weekly" | "daily";
export type ChartPoint = { id: string; x: string; y: number };

export const trendRanges = {
    weekly: { min: "2025-12-08T00:00:00Z", max: "2025-12-15T00:00:00Z" },
    daily: { min: "2025-12-12T00:00:00Z", max: "2025-12-13T00:00:00Z" },
};

export function selectedGarages(selection: GarageSelection) {
    return (selection === "All" ? garages : [selection]).map((garage) => garage.toLowerCase());
}

const weekday = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" });
const timeOfDay = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" });

export function summarizeTrend(data: ChartPoint[], selection: GarageSelection, period: TrendPeriod) {
    const garageIds = selectedGarages(selection);
    const { min, max } = trendRanges[period];
    const start = Date.parse(min);
    const end = Date.parse(max);
    const formatter = period === "weekly" ? weekday : timeOfDay;
    const buckets = new Map<string, { total: number; count: number }>();

    for (const point of data) {
        if (!garageIds.includes(point.id[0]) || !Number.isFinite(point.y)) continue;
        const timestamp = Date.parse(point.x);
        if (!Number.isFinite(timestamp) || timestamp < start || timestamp >= end) continue;

        const label = formatter.format(timestamp);
        const bucket = buckets.get(label) ?? { total: 0, count: 0 };
        bucket.total += point.y;
        bucket.count += 1;
        buckets.set(label, bucket);
    }

    if (buckets.size < 2) {
        const scope = selection === "All" ? "the selected garages" : `Garage ${selection}`;
        return `Insufficient ${period} prediction data for ${scope}.`;
    }

    const averages = Array.from(buckets, ([label, { total, count }]) => ({ label, value: total / count }));
    const lowest = Math.min(...averages.map(({ value }) => value));
    const highest = Math.max(...averages.map(({ value }) => value));

    if (lowest === highest) {
        return period === "weekly"
            ? "Average predicted occupancy is the same each day."
            : "The predicted difference from usual occupancy is steady throughout the day.";
    }

    const labelsAt = (value: number) => averages.filter((average) => average.value === value).map(({ label }) => label);
    const formatList = new Intl.ListFormat("en-US");
    const lowLabels = formatList.format(labelsAt(lowest));
    const highLabels = formatList.format(labelsAt(highest));

    if (period === "weekly") {
        return `On average, occupancy is highest on ${highLabels} and lowest on ${lowLabels}.`;
    }

    return `Compared with usual occupancy, the prediction is highest at ${highLabels} and lowest at ${lowLabels}.`;
}
