import Chart from 'chart.js/auto';
import 'chartjs-adapter-luxon';
import ChartDeferred from 'chartjs-plugin-deferred';
import { useRef, useEffect } from 'react';
import { selectedGarages, trendRanges, type ChartPoint, type GarageSelection, type TrendPeriod } from './parkingTrends';

type DynamicChartProps = {
    type: TrendPeriod;
    garage: GarageSelection;
    data: ChartPoint[];
};

export default function DynamicChart (props: DynamicChartProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        let myChart: Chart<'line', { x: string; y: number }[], unknown> | null = null;
        const sortedData = [...props.data].sort((a, b) => {
            const aTime = new Date(a.x).getTime();
            const bTime = new Date(b.x).getTime();
            return aTime - bTime;
        });

        const ctx = canvasRef.current;
        if (!ctx) return;

        const existingChart = Chart.getChart(ctx);
        if (existingChart) existingChart.destroy();
        myChart = new Chart<'line', { x: string; y: number }[], unknown>(ctx, {
            options: {
                maintainAspectRatio: false,
                scales: {
                    x: {
                        type: 'time',
                        ...trendRanges[props.type],
                        time: {
                            unit: props.type === 'weekly' ? 'day' : 'hour',
                        },
                        adapters: {
                            date: {
                                zone: 'utc'
                            }
                        },
                        ...(props.type === 'weekly' ? {
                            ticks: {
                                callback: function(value: any, index: number) {
                                    const date = new Date(value);
                                    const utcDay = date.getUTCDay();
                                    if (utcDay === 1 && index > 0) return '';
                                    return date.toLocaleDateString(undefined, { weekday: 'short', timeZone: 'UTC' });
                                }
                            }
                        } : {})
                    },
                    y: {
                        ticks: {
                            callback: function(value: any) {
                                return value + '%';
                            }
                        }
                    },
                },
                elements: {
                    point: {
                        pointStyle: false
                    }
                },
                plugins: {
                    deferred: {
                        xOffset: 150,
                        yOffset: '20%',
                        delay: 200
                    },
                    legend: {
                        labels: {
                            boxWidth: 20
                        }
                    },
                    tooltip: props.type === 'weekly' ? {
                        callbacks: {
                            title: function(context: any) {
                                const date = new Date(context[0].parsed.x);
                                let hour = date.getUTCHours();
                                const min = String(date.getUTCMinutes()).padStart(2, '0');
                                const ampm = hour < 12 ? 'AM' : 'PM';
                                let displayHour = hour % 12 === 0 ? 12 : hour % 12;
                                const dayStr = date.toLocaleDateString(undefined, { weekday: 'short', timeZone: 'UTC' });
                                return `${displayHour}:${min} ${ampm} ${dayStr}`;
                            }
                        }
                    } : {
                        callbacks: {
                            title: function(context: any) {
                                const date = new Date(context[0].parsed.x);
                                let hour = date.getUTCHours();
                                const min = String(date.getUTCMinutes()).padStart(2, '0');
                                const ampm = hour < 12 ? 'AM' : 'PM';
                                let displayHour = hour % 12 === 0 ? 12 : hour % 12;
                                return `${displayHour}:${min} ${ampm}`;
                            }
                        }
                    },
                }
            },
            plugins: [ChartDeferred],
            type: 'line',
            data: {
                datasets: [
                    ...selectedGarages(props.garage).map(letter => ({
                        label: letter.toUpperCase(),
                        data: sortedData
                            .filter((row) => row.id[0] === letter)
                            .map((row) => ({
                                x: row.x,
                                y: row.y * 100,
                            })),
                        spanGaps: true
                    }))
                ]
            }
        });

        return () => {
            if (myChart) myChart.destroy();
        };
    }, [props.type, props.garage, props.data]);

    return (
        <div style={{height: 350, width: '100%'}}>
            <canvas ref={canvasRef}></canvas>
        </div>
    )
}
