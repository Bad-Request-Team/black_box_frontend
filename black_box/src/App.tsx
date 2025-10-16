import './App.css';
import React from 'react';
import ReactApexChart from 'react-apexcharts';
import Box, { threadMessageV, lastMessageV } from './components/Box';

type ChartBlockProps = {
    title: string;
    numbers: number[] | (string | number)[];
};

const ChartBlock: React.FC<ChartBlockProps> = ({ title, numbers }) => {
    const safeNumbers = Array.isArray(numbers) ? numbers : [];
    const points = safeNumbers.map((v, i) => ({
        x: i + 1,
        y: typeof v === 'number' ? v : Number(v) || 0
    }));

    const [state] = React.useState<any>({
        series: [{ name: title, data: points }],
        options: {
            chart: {
                type: 'area',
                height: 300,
                zoom: { enabled: false },
                toolbar: { show: false },
                foreColor: '#ffffff',
                background: 'transparent'
            },
            colors: ['#FFFFFF'],
            markers: { size: 4, colors: ['#FFFFFF'], strokeColors: '#000000', strokeWidth: 1 },
            fill: {
                type: 'gradient',
                colors: ['#FFFFFF'],
                gradient: {
                    shade: 'light',
                    type: 'vertical',
                    shadeIntensity: 0,
                    inverseColors: false,
                    opacityFrom: 0.45,
                    opacityTo: 0.03,
                    stops: [0, 80, 100]
                }
            },
            dataLabels: { enabled: false },
            stroke: { curve: 'straight' },
            title: { text: title, align: 'left', style: { fontSize: '14px' } },
            labels: points.map((p) => String(p.x)),
            xaxis: { type: 'category', categories: points.map((p) => p.x) },
            yaxis: { opposite: false },
            legend: { horizontalAlign: 'left' },
            tooltip: {
                x: { formatter: (val: any) => `id ${val}` },
                y: { formatter: (val: any) => String(val) }
            },
            grid: {
                borderColor: 'rgba(255,255,255,0.00)',
                strokeDashArray: 4,
                xaxis: { lines: { show: true } },
                yaxis: { lines: { show: false } }
            }
        }
    });

    return (
        <div className="chart-card" aria-hidden={points.length === 0}>
            <div className="chart-title">{title}</div>
            <ReactApexChart options={state.options} series={state.series} type="area" height={300} />
        </div>
    );
};

const App: React.FC = () => {
    const aggressive = threadMessageV?.aggressive_percent ?? [];
    const hasAgg = Array.isArray(aggressive) && aggressive.length > 0;

    // Готовим список значений из "last"
    const last = lastMessageV;
    let lastItems: [string, string | number][] = [];
    let left: [string, string | number][] = [];
    let right: [string, string | number][] = [];

    if (last?.drivers_count !== undefined) {
        lastItems = [
            ['Всего водителей', last.drivers_count],
            ['Агрессивных водителей', last.aggressive_drivers_count],
            ['Обычных водителей', last.normal_drivers_count],
            ['Резких торможений', last.abrupt_braking_count],
            ['Резких ускорений', last.abrupt_acceleration_count],
            ['Средняя скорость', last.avg_speed],
            ['Средний угол поворота', last.avg_angle],
            ['Среднее ускорение', last.avg_acc]
        ];

        const mid = Math.ceil(lastItems.length / 2);
        left = lastItems.slice(0, mid);
        right = lastItems.slice(mid);
    }

    return (
        <div className="App" style={{ padding: 16 }}>
            {/* один график */}
            {hasAgg && (
                <div className="charts-row" role="region" aria-label="Charts">
                    <ChartBlock title="Процент агрессивных водителей" numbers={aggressive} />
                </div>
            )}

            {/* коробка посередине */}
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 18 }}>
                <Box />
            </div>

            {/* таблица снизу */}
            {lastItems.length > 0 && (
                <div className="last-grid" style={{ marginTop: "10%" }}>
                    <div className="last-column">
                        {left.map(([k, v]) => (
                            <div key={k} className="last-item">
                                <div className="last-key">{k}</div>
                                <div className="last-value">{String(v)}</div>
                            </div>
                        ))}
                    </div>

                    <div className="last-column">
                        {right.map(([k, v]) => (
                            <div key={k} className="last-item">
                                <div className="last-key">{k}</div>
                                <div className="last-value">{String(v)}</div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default App;
