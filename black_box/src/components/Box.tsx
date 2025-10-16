import './Box.css';
import React, { useEffect, useRef, useState } from "react";
import box from '../img/box.png';
import config from "../config.json";

let threadMessageV: ThreadMessage | null;
let lastMessageV: LastMessage | null;

export async function sendVideoInChunks(
    state: { videoFile?: File | Blob },
    endpoint: string,
    chunkSize = 256 * 1024
): Promise<void> {
    if (!state?.videoFile) throw new Error("videoFile not found in state");
    const file = state.videoFile as Blob;
    const totalSize = file.size;
    if (totalSize === 0) return;

    const ws = new WebSocket(endpoint);
    ws.binaryType = "blob";

    function waitOpen(): Promise<void> {
        return new Promise((resolve, reject) => {
            const onopen = () => { cleanup(); resolve(); };
            const onerror = () => { cleanup(); reject(new Error("WebSocket error on open")); };
            function cleanup() {
                ws.removeEventListener("open", onopen);
                ws.removeEventListener("error", onerror);
            }
            ws.addEventListener("open", onopen);
            ws.addEventListener("error", onerror);
        });
    }

    function waitForDrain(targetThreshold = 512 * 1024): Promise<void> {
        return new Promise((resolve) => {
            const check = () => {
                if (ws.readyState !== WebSocket.OPEN) return resolve();
                if (ws.bufferedAmount <= targetThreshold) return resolve();
                setTimeout(check, 50);
            };
            check();
        });
    }

    await waitOpen();

    return new Promise<void>(async (resolve, reject) => {
        const onError = () => { cleanupListeners(); reject(new Error("WebSocket error during transfer")); };
        const onClose = () => { cleanupListeners(); resolve(); };
        function cleanupListeners() {
            ws.removeEventListener("error", onError);
            ws.removeEventListener("close", onClose);
        }
        ws.addEventListener("error", onError);
        ws.addEventListener("close", onClose);

        try {
            ws.send(JSON.stringify({ type: "start_file_sending" }));

            let offset = 0;
            let index = 0;
            while (offset < totalSize) {
                const end = Math.min(offset + chunkSize, totalSize);
                const chunk = file.slice(offset, end);
                const header = JSON.stringify({ type: "file", index }) + "\n";
                const payload = new Blob([header, chunk]);
                ws.send(payload);
                await waitForDrain();
                offset = end;
                index += 1;
            }

            ws.send(JSON.stringify({ type: "end_file_sending" }));
            setTimeout(() => { cleanupListeners(); resolve(); }, 100);
        } catch (err) {
            cleanupListeners();
            reject(err);
        }
    });
}

/* Новые типы сообщений */
interface ThreadMessage {
    type: "thread";
    aggressive_percent: number[];
    lane_percent: number[];
}

interface LastMessage {
    type: "last";
    drivers_count: number;
    aggressive_drivers_count: number;
    normal_drivers_count: number;
    abrupt_braking_count: number;
    abrupt_acceleration_count: number;
    avg_speed: number;
    avg_angle: number;
    avg_acc: number;
}

function Box() {
    const [videoFile, setVideoFile] = useState<File | null>(null);
    const [threadMessage, setThreadMessage] = useState<ThreadMessage | null>(null);
    const [lastMessage, setLastMessage] = useState<LastMessage | null>(null);
    const wsRef = useRef<WebSocket | null>(null);
    const endpoint: string =
        (config.base.startsWith("ws://") || config.base.startsWith("wss://"))
            ? config.base + config.endpoint
            : `ws://${config.base}${config.endpoint}`;


    useEffect(() => {
        const ws = new WebSocket(endpoint);
        ws.binaryType = "blob";
        wsRef.current = ws;

        const handleMessage = async (ev: MessageEvent) => {
            try {
                let parsed: any = null;
                if (typeof ev.data === "string") parsed = JSON.parse(ev.data);
                else if (ev.data instanceof Blob) parsed = JSON.parse(await ev.data.text());
                else if (ev.data instanceof ArrayBuffer) parsed = JSON.parse(new TextDecoder().decode(ev.data));
                else return;

                if (!parsed || typeof parsed.type !== "string") return;

                if (parsed.type === "thread") {
                    const message: ThreadMessage = {
                        type: "thread",
                        aggressive_percent: Array.isArray(parsed.aggressive_percent) ? parsed.aggressive_percent.map(Number) : [],
                        lane_percent: Array.isArray(parsed.lane_percent) ? parsed.lane_percent.map(Number) : []
                    };
                    setThreadMessage(message);
                    threadMessageV = message;
                } else if (parsed.type === "last") {
                    const message: LastMessage = {
                        type: "last",
                        drivers_count: Number(parsed.drivers_count ?? 0),
                        aggressive_drivers_count: Number(parsed.aggressive_drivers_count ?? 0),
                        normal_drivers_count: Number(parsed.normal_drivers_count ?? 0),
                        abrupt_braking_count: Number(parsed.abrupt_braking_count ?? 0),
                        abrupt_acceleration_count: Number(parsed.abrupt_acceleration_count ?? 0),
                        avg_speed: Number(parsed.avg_speed ?? 0),
                        avg_angle: Number(parsed.avg_angle ?? 0),
                        avg_acc: Number(parsed.avg_acc ?? 0)
                    };
                    setLastMessage(message);
                    lastMessageV = message;
                }
            } catch (err) {
                console.warn("Failed to parse WS message:", err);
            }
        };

        ws.addEventListener("message", handleMessage);
        return () => {
            ws.removeEventListener("message", handleMessage);
            try { ws.close(); } catch { /* ignore */ }
            wsRef.current = null;
        };
    }, [endpoint]);

    const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0] ?? null;
        if (!f) return setVideoFile(null);
        if (!f.type.startsWith("video/")) return alert("Пожалуйста, выберите видеофайл");
        setVideoFile(f);
        sendVideoInChunks({ videoFile: f }, endpoint).catch(console.error);
    };

    return (
        <div className="Box">
            <img className="box_img" src={box} alt="1" height="100" width="100" />
            <input className="box_input" type="file" accept="video/*" onChange={onChange} />
        </div>
    );
}

export default Box;
export { threadMessageV, lastMessageV };
