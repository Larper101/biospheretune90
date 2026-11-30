"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

const emptySubscribe = () => () => {};

function getSpeechSupportedSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  const win = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
}

function getTtsSupportedSnapshot(): boolean {
  return typeof window !== "undefined" && typeof window.speechSynthesis !== "undefined";
}

export function useVoiceInteraction() {
  const speechSupported = useSyncExternalStore(
    emptySubscribe,
    getSpeechSupportedSnapshot,
    () => false
  );
  const ttsSupported = useSyncExternalStore(
    emptySubscribe,
    getTtsSupportedSnapshot,
    () => false
  );
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      if (typeof window !== "undefined" && typeof window.speechSynthesis !== "undefined") {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  const startListening = useCallback(
    (onFinalTranscript?: (text: string) => void) => {
      setVoiceError(null);
      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      };
      const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (!Ctor) {
        setVoiceError(
          "Voice recognition is not supported in this browser. Use text input instead."
        );
        return;
      }

      try {
        recognitionRef.current?.abort();
        const recognition = new Ctor();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = "en-US";

        let finalCaptured = "";

        recognition.onresult = (event) => {
          let interim = "";
          for (let i = 0; i < event.results.length; i++) {
            const res = event.results[i];
            const text = res[0]?.transcript ?? "";
            if (res.isFinal) {
              finalCaptured += text;
            } else {
              interim += text;
            }
          }
          const combined = (finalCaptured || interim).trim();
          setTranscript(combined);
          if (finalCaptured.trim() && onFinalTranscript) {
            onFinalTranscript(finalCaptured.trim());
          }
        };

        recognition.onerror = (event) => {
          setVoiceError(
            event.error === "not-allowed"
              ? "Microphone permission was denied. Allow mic access or type your request."
              : `Voice input stopped (${event.error}). You can type your request anytime.`
          );
          setIsListening(false);
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = recognition;
        setTranscript("");
        setIsListening(true);
        recognition.start();
      } catch {
        setVoiceError("Could not start microphone capture.");
        setIsListening(false);
      }
    },
    []
  );

  const speakText = useCallback((text: string) => {
    if (typeof window === "undefined" || typeof window.speechSynthesis === "undefined") {
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.slice(0, 650));
    utterance.rate = 1.02;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && typeof window.speechSynthesis !== "undefined") {
      window.speechSynthesis.cancel();
    }
  }, []);

  return {
    speechSupported,
    ttsSupported,
    isListening,
    transcript,
    setTranscript,
    voiceError,
    startListening,
    stopListening,
    speakText,
    stopSpeaking,
  };
}
