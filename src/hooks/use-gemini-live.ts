'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

// PCM Conversion Utilities
const floatTo16BitPCM = (float32Array: Float32Array) => {
    const buffer = new ArrayBuffer(float32Array.length * 2);
    const view = new DataView(buffer);
    let offset = 0;
    for (let i = 0; i < float32Array.length; i++, offset += 2) {
        const s = Math.max(-1, Math.min(1, float32Array[i]));
        view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return buffer;
};

const base64ToFloat32 = (base64: string) => {
    const binaryString = window.atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    const int16 = new Int16Array(bytes.buffer);
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) {
        float32[i] = int16[i] / 32768.0;
    }
    return float32;
};

interface UseGeminiLiveProps {
    apiKey: string;
    systemInstruction?: string;
}

export const useGeminiLive = ({ apiKey, systemInstruction }: UseGeminiLiveProps) => {
    const [connected, setConnected] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const wsRef = useRef<WebSocket | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const micStreamRef = useRef<MediaStream | null>(null);
    const micNodeRef = useRef<ScriptProcessorNode | null>(null);
    const speakerQueueRef = useRef<Float32Array[]>([]);
    const isPlayingRef = useRef(false);

    const stop = useCallback(() => {
        if (wsRef.current) wsRef.current.close();
        if (micStreamRef.current) micStreamRef.current.getTracks().forEach(t => t.stop());
        if (micNodeRef.current) micNodeRef.current.disconnect();
        if (audioContextRef.current) audioContextRef.current.close();

        wsRef.current = null;
        micStreamRef.current = null;
        micNodeRef.current = null;
        audioContextRef.current = null;

        setConnected(false);
        setIsListening(false);
        setIsSpeaking(false);
    }, []);

    const playQueue = useCallback(async () => {
        if (isPlayingRef.current || speakerQueueRef.current.length === 0 || !audioContextRef.current) return;

        isPlayingRef.current = true;
        setIsSpeaking(true);

        while (speakerQueueRef.current.length > 0) {
            const data = speakerQueueRef.current.shift()!;
            if (!data) continue;

            const buffer = audioContextRef.current.createBuffer(1, data.length, 24000);
            buffer.getChannelData(0).set(data);

            const source = audioContextRef.current.createBufferSource();
            source.buffer = buffer;
            source.connect(audioContextRef.current.destination);

            await new Promise<void>(resolve => {
                source.onended = () => resolve();
                source.start();
            });
        }

        isPlayingRef.current = false;
        setIsSpeaking(false);
    }, []);

    const connect = useCallback(async () => {
        try {
            const url = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BiDiGenerateContent?key=${apiKey}`;
            const ws = new WebSocket(url);
            wsRef.current = ws;

            ws.onopen = () => {
                console.log('Gemini Live Connected');
                setConnected(true);

                // Send setup message
                const setup = {
                    setup: {
                        model: "models/gemini-2.0-flash-exp",
                        generation_config: {
                            response_modalities: ["audio"],
                            speech_config: {
                                voice_config: {
                                    prebuilt_voice_config: {
                                        voice_name: "Puck" // or Charon, Aoede, Kore, Fenrir
                                    }
                                }
                            }
                        },
                        system_instruction: {
                            parts: [{ text: systemInstruction || "You are Muthurasu, a helpful AI portfolio assistant." }]
                        }
                    }
                };
                ws.send(JSON.stringify(setup));
            };

            ws.onmessage = async (event) => {
                const response = JSON.parse(event.data);

                if (response.server_content?.model_turn?.parts) {
                    for (const part of response.server_content.model_turn.parts) {
                        if (part.inline_data?.data) {
                            const audioData = base64ToFloat32(part.inline_data.data);
                            speakerQueueRef.current.push(audioData);
                            playQueue();
                        }
                    }
                }

                if (response.server_content?.turn_complete) {
                    console.log('Turn complete');
                }
            };

            ws.onerror = (e) => {
                console.error('WS Error', e);
                setError('Connection error');
            };

            ws.onclose = () => {
                console.log('Gemini Live Disconnected');
                stop();
            };

            // Setup Audio
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            micStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });

            const source = audioContextRef.current.createMediaStreamSource(micStreamRef.current);
            const processor = audioContextRef.current.createScriptProcessor(4096, 1, 1);
            micNodeRef.current = processor;

            processor.onaudioprocess = (e) => {
                if (ws.readyState === WebSocket.OPEN && !isPlayingRef.current) {
                    const inputData = e.inputBuffer.getChannelData(0);
                    const pcm = floatTo16BitPCM(inputData);
                    const base64 = btoa(String.fromCharCode(...new Uint8Array(pcm)));

                    ws.send(JSON.stringify({
                        realtime_input: {
                            media_chunks: [{
                                data: base64,
                                mime_type: "audio/pcm"
                            }]
                        }
                    }));
                    setIsListening(true);
                } else {
                    setIsListening(false);
                }
            };

            source.connect(processor);
            processor.connect(audioContextRef.current.destination);

        } catch (e: any) {
            console.error('Failed to connect to Gemini Live', e);
            setError(e.message);
            stop();
        }
    }, [apiKey, systemInstruction, playQueue, stop]);

    return { connect, stop, connected, isSpeaking, isListening, error };
};
