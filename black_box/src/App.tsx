// src/App.tsx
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
            chart: { type: 'area', height: 300, zoom: { enabled: false }, toolbar: { show: false } },
            dataLabels: { enabled: false },
            stroke: { curve: 'straight' },
            title: { text: title, align: 'left', style: { fontSize: '14px' } },
            labels: points.map((p) => String(p.x)),
            xaxis: { type: 'category', categories: points.map((p) => p.x) },
            yaxis: { opposite: false },
            legend: { horizontalAlign: 'left' },
            tooltip: { x: { formatter: (val: any) => `id ${val}` }, y: { formatter: (val: any) => String(val) } }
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
    const avgSpeed = threadMessageV?.avg_speed ?? [];
    const aggressive = threadMessageV?.aggressive_percent ?? [];

    const hasAvg = Array.isArray(avgSpeed) && avgSpeed.length > 0;
    const hasAgg = Array.isArray(aggressive) && aggressive.length > 0;
    const anyCharts = hasAvg || hasAgg;

    return (
        <div className="App" style={{ padding: 16 }}>
            <Box />
            <label style={{ color: 'white', display: 'block', marginTop: 12 }}>
                {lastMessageV ? lastMessageV.type : ''}
            </label>

            {anyCharts ? (
                <div className="charts-row" role="region" aria-label="Charts">
                    {hasAvg && <ChartBlock title="avg_speed" numbers={avgSpeed} />}
                    {hasAgg && <ChartBlock title="aggressive_percent" numbers={aggressive} />}
                </div>
            ) : (
                <div style={{ color: 'rgba(255,255,255,0.6)', marginTop: 12, fontSize: 13 }}>

                </div>
            )}
        </div>
    );
};

export default App;
