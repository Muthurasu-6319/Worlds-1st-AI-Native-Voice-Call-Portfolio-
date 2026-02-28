import { useRef, useCallback, useEffect, useState } from 'react';

export const useSpeech = () => {
    const [isSpeaking, setIsSpeaking] = useState(false);
    const spokenSentences = useRef<Set<string>>(new Set());
    const queue = useRef<string[]>([]);
    const isProcessing = useRef(false);

    // Stop all speech
    const stopSpeech = useCallback(() => {
        window.speechSynthesis.cancel();
        spokenSentences.current.clear();
        queue.current = [];
        isProcessing.current = false;
        setIsSpeaking(false);
    }, []);

    const processQueue = useCallback(() => {
        if (isProcessing.current || queue.current.length === 0) return;

        isProcessing.current = true;
        const text = queue.current.shift()!;

        const utterance = new SpeechSynthesisUtterance(text);

        // Language detection
        const isTamil = /[\u0B80-\u0BFF]/.test(text);
        const voices = window.speechSynthesis.getVoices();

        if (isTamil) {
            const tamilVoice = voices.find(v => v.lang.startsWith('ta'));
            if (tamilVoice) {
                utterance.voice = tamilVoice;
                utterance.lang = 'ta-IN';
            }
        } else {
            const englishVoice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Male') || v.name.includes('Google'))) || voices.find(v => v.lang.startsWith('en'));
            if (englishVoice) {
                utterance.voice = englishVoice;
                utterance.lang = 'en-US';
            }
        }

        utterance.rate = 1.1;
        utterance.pitch = 1.0;


        utterance.onstart = () => {
            setIsSpeaking(true);
        };

        utterance.onend = () => {
            isProcessing.current = false;
            if (queue.current.length === 0) {
                setIsSpeaking(false);
            }
            processQueue();
        };

        utterance.onerror = (e: any) => {
            // Check if it's a real error or just a cancel/interruption
            if (e.error !== 'interrupted' && e.error !== 'canceled') {
                console.error('Speech synthesis error:', e);
            }
            isProcessing.current = false;
            setIsSpeaking(false);
            processQueue();
        };

        // Ensure we are not paused
        if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
        }

        window.speechSynthesis.speak(utterance);
    }, []);



    const speak = useCallback((text: string) => {
        // Split text into sentences but keep them manageable
        // This regex looks for punctuation followed by space or end of string
        const sentences = text.match(/[^.!?]+[.!?]+(?:\s|$)/g) || [text];

        sentences.forEach(sentence => {
            const trimmed = sentence.trim();
            if (trimmed && !spokenSentences.current.has(trimmed)) {
                spokenSentences.current.add(trimmed);
                queue.current.push(trimmed);
            }
        });

        processQueue();
    }, [processQueue]);

    useEffect(() => {
        const loadVoices = () => {
            window.speechSynthesis.getVoices();
        };
        loadVoices();
        if (window.speechSynthesis.onvoiceschanged !== undefined) {
            window.speechSynthesis.onvoiceschanged = loadVoices;
        }
        return () => {
            if (window.speechSynthesis.onvoiceschanged !== undefined) {
                window.speechSynthesis.onvoiceschanged = null;
            }
            window.speechSynthesis.cancel();
        };
    }, []);

    return { speak, stopSpeech, isSpeaking };
};
