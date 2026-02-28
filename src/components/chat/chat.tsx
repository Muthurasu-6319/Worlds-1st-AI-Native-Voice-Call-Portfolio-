'use client';
import { useChat } from '@ai-sdk/react';
import { AnimatePresence, motion } from 'framer-motion';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { toast } from 'sonner';

// Component imports
import ChatBottombar from '@/components/chat/chat-bottombar';
import ChatLanding from '@/components/chat/chat-landing';
import ChatMessageContent from '@/components/chat/chat-message-content';
import { SimplifiedChatView } from '@/components/chat/simple-chat-view';
import {
  ChatBubble,
  ChatBubbleMessage,
} from '@/components/ui/chat/chat-bubble';
import WelcomeModal from '@/components/welcome-modal';
import { Info, Volume2, VolumeX, Phone, PhoneOff, Mic, MicOff } from 'lucide-react';
import HelperBoost from './HelperBoost';
import { useSpeech } from '@/hooks/use-speech';
import { useSTT } from '@/hooks/use-stt';
import { useGeminiLive } from '@/hooks/use-gemini-live';
import { Button } from '../ui/button';



// ClientOnly component for client-side rendering
//@ts-ignore
const ClientOnly = ({ children }) => {
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  if (!hasMounted) {
    return null;
  }

  return <>{children}</>;
};

// Define Avatar component props interface
interface AvatarProps {
  hasActiveTool: boolean;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isTalking: boolean;
}

// Dynamic import of Avatar component
const Avatar = dynamic<AvatarProps>(
  () =>
    Promise.resolve(({ hasActiveTool, videoRef, isTalking }: AvatarProps) => {
      // This function will only execute on the client
      const isIOS = () => {
        // Multiple detection methods
        const userAgent = window.navigator.userAgent;
        const platform = window.navigator.platform;
        const maxTouchPoints = window.navigator.maxTouchPoints || 0;

        // UserAgent-based check
        const isIOSByUA =
          //@ts-ignore
          /iPad|iPhone|iPod/.test(userAgent) && !window.MSStream;

        // Platform-based check
        const isIOSByPlatform = /iPad|iPhone|iPod/.test(platform);

        // iPad Pro check
        const isIPadOS =
          //@ts-ignore
          platform === 'MacIntel' && maxTouchPoints > 1 && !window.MSStream;

        // Safari check
        const isSafari = /Safari/.test(userAgent) && !/Chrome/.test(userAgent);

        return isIOSByUA || isIOSByPlatform || isIPadOS || isSafari;
      };

      // Conditional rendering based on detection
      return (
        <div
          className={`flex items-center justify-center rounded-full transition-all duration-300 ${hasActiveTool ? 'h-20 w-20' : 'h-28 w-28'}`}
        >
          <div
            className="relative cursor-pointer"
            onClick={() => (window.location.href = '/')}
          >
            {isIOS() ? (
              <img
                src="/landing-memojis.png"
                alt="iOS avatar"
                className="h-full w-full scale-[1.8] object-contain"
              />
            ) : (
              <video
                ref={videoRef}
                className="h-full w-full scale-[1.8] object-contain"
                muted
                playsInline
                loop
              >
                <source src="/final_memojis.webm" type="video/webm" />
                <source src="/final_memojis_ios.mp4" type="video/mp4" />
              </video>
            )}
          </div>
        </div>
      );
    }),
  { ssr: false }
);

const MOTION_CONFIG = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 20 },
  transition: {
    duration: 0.3,
    ease: 'easeOut' as const,
  },
};

const Chat = () => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('query');
  const chatMode = searchParams.get('mode'); // 'chat' or 'call'

  const [autoSubmitted, setAutoSubmitted] = useState(false);
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [isCallMode, setIsCallMode] = useState(chatMode === 'call');
  const [speechEnabled, setSpeechEnabled] = useState(chatMode === 'call');

  const { speak, stopSpeech, isSpeaking: legacySpeaking } = useSpeech();
  const { isListening: legacyListening, transcript, interimTranscript, startListening, stopListening, setTranscript } = useSTT();
  const [cmsData, setCmsData] = useState<any>(null);

  // Fetch CMS data for Gemini Live system prompt
  useEffect(() => {
    fetch('/api/cms/public')
      .then(res => {
        if (!res.ok) throw new Error('CMS Fetch failed');
        return res.json();
      })
      .then(data => setCmsData(data))
      .catch(err => console.error('CMS Data Error:', err));
  }, []);


  const systemInstruction = cmsData ? `
    Act as Muthurasu, a developer from India. This is your portfolio. 
    Bio: ${cmsData.about?.bio}
    Talk casual, friendly. If asked in English, reply in English. If asked in Tamil/Tanglish, reply in Tanglish.
    Respond in MAX 2 short sentences. Be extremely direct. 
    You are NOT an AI model, you are Muthurasu's voice agent.
  ` : "You are Muthurasu, a helpful AI portfolio assistant.";

  const {
    connect: connectGemini,
    stop: stopGemini,
    connected: geminiConnected,
    isSpeaking: geminiSpeaking,
    isListening: geminiListening,
    error: geminiError
  } = useGeminiLive({
    apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY || '',
    systemInstruction
  });

  const isSpeaking = isCallMode ? geminiSpeaking : legacySpeaking;
  const isListening = isCallMode ? geminiListening : legacyListening;




  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    isLoading,
    stop,
    setMessages,
    setInput,
    reload,
    addToolResult,
    append,
  } = useChat({
    onResponse: (response) => {
      if (response) {
        setLoadingSubmit(false);
      }
    },
    onFinish: () => {
      setLoadingSubmit(false);
    },
    onError: (error) => {
      setLoadingSubmit(false);
      stopSpeech();
      console.error('Chat error:', error.message, error.cause);
      toast.error(`Error: ${error.message}`);
    },
    onToolCall: (tool) => {
      const toolName = tool.toolCall.toolName;
      console.log('Tool call:', toolName);
    },
  });

  // Combine loading and speaking for avatar animation
  const isTalking = isLoading || isSpeaking;

  const { currentAIMessage, latestUserMessage, hasActiveTool } = useMemo(() => {
    const latestAIMessageIndex = messages.findLastIndex(
      (m) => m.role === 'assistant'
    );
    const latestUserMessageIndex = messages.findLastIndex(
      (m) => m.role === 'user'
    );

    const result = {
      currentAIMessage:
        latestAIMessageIndex !== -1 ? messages[latestAIMessageIndex] : null,
      latestUserMessage:
        latestUserMessageIndex !== -1 ? messages[latestUserMessageIndex] : null,
      hasActiveTool: false,
    };

    if (result.currentAIMessage) {
      result.hasActiveTool =
        result.currentAIMessage.parts?.some(
          (part) =>
            part.type === 'tool-invocation' &&
            part.toolInvocation?.state === 'result'
        ) || false;
    }

    if (latestAIMessageIndex < latestUserMessageIndex) {
      result.currentAIMessage = null;
    }

    return result;
  }, [messages]);

  // Effect to handle TTS
  useEffect(() => {
    if (speechEnabled && currentAIMessage?.content) {
      speak(currentAIMessage.content);
    }
  }, [currentAIMessage?.content, speechEnabled, speak]);

  const isToolInProgress = messages.some(
    (m) =>
      m.role === 'assistant' &&
      m.parts?.some(
        (part) =>
          part.type === 'tool-invocation' &&
          part.toolInvocation?.state !== 'result'
      )
  );

  //@ts-ignore
  const submitQuery = (query) => {
    if (!query || !query.trim() || isToolInProgress) return;

    setLoadingSubmit(true);
    append({
      role: 'user',
      content: query,
    });
  };

  // Initial greeting logic
  const triggerGreeting = useCallback(() => {
    const greeting = "I'm Muthurasu. How can I help you?";
    setMessages([
      {
        id: 'initial-greeting',
        role: 'assistant',
        content: greeting,
      },
    ]);
    speak(greeting);
    setAutoSubmitted(true);
  }, [setMessages, speak]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.loop = true;
      videoRef.current.muted = true;
      videoRef.current.playsInline = true;
      videoRef.current.pause();
    }

    if (initialQuery && initialQuery.trim() !== '' && !autoSubmitted) {
      setAutoSubmitted(true);
      setInput('');
      submitQuery(initialQuery);
    } else if (isCallMode && !autoSubmitted && messages.length === 0) {
      triggerGreeting();
    } else if (isCallMode && !autoSubmitted) {
      setAutoSubmitted(true);
    }
  }, [initialQuery, autoSubmitted, isCallMode, messages.length, triggerGreeting]);




  // Handle STT results ONLY in normal mode (Call Mode uses Gemini Live directly)
  useEffect(() => {
    if (!isCallMode && transcript && !isLoading) {
      submitQuery(transcript);
      setTranscript('');
    }
  }, [transcript, isCallMode, isLoading]);


  // Auto-start listening in normal mode if someone manually enabled speech
  useEffect(() => {
    if (!isCallMode && speechEnabled && !isLoading && !isSpeaking && !isListening) {
      const timer = setTimeout(() => {
        startListening();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isCallMode, speechEnabled, isLoading, isSpeaking, isListening, startListening]);


  // Stop listening when AI starts speaking or loading
  useEffect(() => {
    if (isListening && (isLoading || isSpeaking)) {
      stopListening();
    }
  }, [isListening, isLoading, isSpeaking, stopListening]);


  useEffect(() => {
    if (videoRef.current) {
      if (isTalking) {
        videoRef.current.play().catch((error) => {
          console.error('Failed to play video:', error);
        });
      } else {
        videoRef.current.pause();
      }
    }
  }, [isTalking]);

  //@ts-ignore
  const onSubmit = (e) => {
    e.preventDefault();

    if (!input.trim() || isToolInProgress) return;
    submitQuery(input);
    setInput('');
  };

  const handleStop = () => {
    stop();
    stopSpeech();
    setLoadingSubmit(false);
  };

  // Check if this is the initial empty state (no messages)
  const isEmptyState =
    !currentAIMessage && !latestUserMessage && !loadingSubmit;

  // Calculate header height based on hasActiveTool
  const headerHeight = hasActiveTool ? 100 : 180;

  return (
    <div className="relative h-screen overflow-hidden">
      <div className="absolute top-6 right-8 z-51 flex flex-col-reverse items-center justify-center gap-1 md:flex-row">
        <Button
          variant="ghost"
          size="icon"
          className="rounded-2xl bg-white/30 p-3 shadow-lg backdrop-blur-lg hover:bg-white/60"
          onClick={() => {
            if (isCallMode) {
              setIsCallMode(false);
              setSpeechEnabled(false);
              stopSpeech();
              stopListening();
              stopGemini();
            } else {
              setIsCallMode(true);
              setSpeechEnabled(true);
              connectGemini();
            }
          }}

        >
          {isCallMode ? <PhoneOff className="h-5 w-5 text-red-500" /> : <Phone className="h-5 w-5 text-green-600" />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-2xl bg-white/30 p-3 shadow-lg backdrop-blur-lg hover:bg-white/60"
          onClick={() => {
            if (speechEnabled) {
              stopSpeech();
            }
            setSpeechEnabled(!speechEnabled);
          }}
        >
          {speechEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
        </Button>

        <WelcomeModal
          trigger={
            <div className="hover:bg-accent cursor-pointer rounded-2xl px-3 py-1.5">
              <Info className="text-accent-foreground h-8" />
            </div>
          }
        />
      </div>

      {/* Fixed Avatar Header with Gradient */}
      <div
        className="fixed top-0 right-0 left-0 z-50"
        style={{
          background:
            'linear-gradient(to bottom, rgba(255, 255, 255, 1) 0%, rgba(255, 255, 255, 0.95) 30%, rgba(255, 255, 255, 0.8) 50%, rgba(255, 255, 255, 0) 100%)',
        }}
      >
        <div
          className={`transition-all duration-300 ease-in-out ${hasActiveTool ? 'pt-6 pb-0' : 'py-6'}`}
        >
          <div className="flex justify-center">
            <ClientOnly>
              <Avatar
                hasActiveTool={hasActiveTool}
                videoRef={videoRef}
                isTalking={isTalking}
              />
            </ClientOnly>
          </div>

          <AnimatePresence>
            {latestUserMessage && !currentAIMessage && (
              <motion.div
                {...MOTION_CONFIG}
                className="mx-auto flex max-w-3xl px-4"
              >
                <ChatBubble variant="sent">
                  <ChatBubbleMessage>
                    <ChatMessageContent
                      message={latestUserMessage}
                      isLast={true}
                      isLoading={false}
                      reload={() => Promise.resolve(null)}
                    />
                  </ChatBubbleMessage>
                </ChatBubble>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="container mx-auto flex h-full max-w-3xl flex-col">
        {/* Scrollable Chat Content */}
        <div
          className="flex-1 overflow-y-auto px-2"
          style={{ paddingTop: `${headerHeight}px` }}
        >
          <AnimatePresence mode="wait">
            {isEmptyState ? (
              <motion.div
                key="landing"
                className="flex min-h-full items-center justify-center"
                {...MOTION_CONFIG}
              >
                <ChatLanding
                  submitQuery={submitQuery}
                  setIsCallMode={(val) => {
                    setIsCallMode(val);
                    setSpeechEnabled(val);
                    if (val) {
                      setIsCallMode(true);
                      setSpeechEnabled(true);
                      connectGemini();
                    }
                  }}
                />

              </motion.div>
            ) : currentAIMessage ? (
              <div className="pb-4">
                <SimplifiedChatView
                  message={currentAIMessage}
                  isLoading={isLoading}
                  reload={reload}
                  addToolResult={addToolResult}
                />
              </div>
            ) : (
              loadingSubmit && (
                <motion.div
                  key="loading"
                  {...MOTION_CONFIG}
                  className="px-4 pt-18"
                >
                  <ChatBubble variant="received">
                    <ChatBubbleMessage isLoading />
                  </ChatBubble>
                </motion.div>
              )
            )}
          </AnimatePresence>
        </div>

        {/* Fixed Bottom Bar */}
        <div className="sticky bottom-0 bg-white px-2 pt-3 md:px-0 md:pb-4">
          <div className="relative flex flex-col items-center gap-3">
            <HelperBoost submitQuery={submitQuery} setInput={setInput} hasReachedLimit={false} />
            <ChatBottombar
              input={input}
              handleInputChange={handleInputChange}
              handleSubmit={onSubmit}
              isLoading={isLoading}
              stop={handleStop}
              isToolInProgress={isToolInProgress}
              disabled={false}
            />
          </div>
        </div>
      </div>

      {/* Voice Call Overlay */}
      <AnimatePresence>
        {isCallMode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-100 flex flex-col items-center justify-center bg-black/90 backdrop-blur-xl"
          >
            <div className="relative mb-12 flex flex-col items-center">
              <div className={`relative transition-all duration-500 ${isSpeaking || isLoading ? 'scale-110' : 'scale-100'}`}>
                <motion.div
                  animate={isSpeaking || isLoading ? {
                    scale: [1, 1.4, 1],
                    opacity: [0.3, 0.6, 0.3]
                  } : {}}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                  className={`absolute -inset-8 rounded-full ${geminiConnected ? 'bg-green-500/30' : 'bg-blue-500/30'}`}
                />
                <ClientOnly>
                  <div className="h-48 w-48">
                    <Avatar
                      hasActiveTool={false}
                      videoRef={videoRef}
                      isTalking={isTalking}
                    />
                  </div>
                </ClientOnly>
              </div>
              <h2 className="mt-12 text-3xl font-bold text-white">Muthurasu</h2>

              <p className={`mt-2 ${geminiConnected ? 'text-green-400' : 'text-blue-400'}`}>
                {geminiError ? 'Error Connecting' : !geminiConnected ? 'Connecting...' : isLoading ? 'Thinking...' : isSpeaking ? 'Speaking...' : isListening ? 'Listening...' : 'Listening...'}
              </p>
            </div>

            <div className="flex gap-6">
              <Button
                variant="ghost"
                size="icon"
                className={`h-16 w-16 rounded-full transition-all duration-300 ${isListening ? 'bg-green-500 scale-110 shadow-[0_0_20px_rgba(34,197,94,0.5)]' : 'bg-white/10 opacity-70'} text-white`}
                disabled={!geminiConnected}
              >
                {isListening ? <Mic className="h-8 w-8 animate-pulse" /> : <MicOff className="h-8 w-8 text-gray-400" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-16 w-16 rounded-full bg-red-500 text-white hover:bg-red-600"
                onClick={() => {
                  setIsCallMode(false);
                  setSpeechEnabled(false);
                  stopSpeech();
                  stopListening();
                  stopGemini();
                }}
              >
                <PhoneOff className="h-8 w-8" />
              </Button>
            </div>


            {(interimTranscript || transcript) && (
              <div className="absolute bottom-24 px-8 text-center text-lg text-white/70 italic">
                "{interimTranscript || transcript}..."
              </div>
            )}

            {currentAIMessage && !isListening && (
              <div className="absolute bottom-32 max-w-lg px-8 text-center text-xl font-medium text-white">
                {currentAIMessage.content.length > 100 ? currentAIMessage.content.substring(0, 100) + '...' : currentAIMessage.content}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};


export default Chat;
