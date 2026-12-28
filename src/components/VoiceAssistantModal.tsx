import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Mic,
  MicOff,
  Square,
  Volume2,
  VolumeX,
  X,
  AlertCircle,
  Languages,
  CheckCircle2,
  Loader2,
  Check,
  Search,
  Navigation,
  PackagePlus,
  SlidersHorizontal
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  FoodItem,
  FoodCategory,
  StorageLocation,
  PACKAGED_CATEGORIES,
  PACKAGED_UNITS,
  BUSINESS_STORAGE_LOCATIONS
} from '../types';
import {
  parseVoiceCommand,
  ParsedVoiceCommand,
  VoiceLanguage,
  VoiceNavigateTarget
} from '../utils/voiceAssistantParser';
import { ExpiryBucketId } from '../utils/expiryCalculator';

export interface VoiceNavigationOptions {
  expiryBucket?: 'all' | ExpiryBucketId;
  inventoryStatus?: string;
  searchQuery?: string;
}

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentDate: string;
  foodItems: FoodItem[];
  onAddItem: (item: Omit<FoodItem, 'id' | 'status'>) => Promise<void> | void;
  onUpdateQuantity: (
    item: FoodItem,
    targetQuantity: number,
    mode: 'set' | 'deduct'
  ) => Promise<void> | void;
  onNavigate: (tab: VoiceNavigateTarget | string, options?: VoiceNavigationOptions) => void;
}

type RecognitionStatus =
  | 'idle'
  | 'requesting_permission'
  | 'listening'
  | 'processing'
  | 'ready'
  | 'success'
  | 'error';

const VOICE_LANG_STORAGE_KEY = 'freshkeep_voice_lang_v1';

interface LanguageCopy {
  code: VoiceLanguage;
  label: string;
  nativeLabel: string;
  title: string;
  privacyNote: string;
  welcome: string;
  requestingPermission: string;
  listeningPrompt: string;
  processingPrompt: string;
  readyPrompt: string;
  tapToStart: string;
  tapToStop: string;
  spokenLabel: string;
  inputPlaceholder: string;
  examplesLabel: string;
  examples: string[];
  confirmBtn: string;
  cancelBtn: string;
  closeBtn: string;
  unsupportedNotice: string;
  micDeniedError: string;
  micNotFoundError: string;
  micGenericError: string;
}

const LANGUAGE_CONFIG: Record<VoiceLanguage, LanguageCopy> = {
  'en-IN': {
    code: 'en-IN',
    label: 'English',
    nativeLabel: 'English',
    title: 'Multilingual Voice Assistant',
    privacyNote: 'Voice recognition starts only on click. No microphone audio is recorded or stored.',
    welcome:
      'Select a language, tap the microphone button, and speak your inventory command. Review the recognized action before confirming.',
    requestingPermission: 'Requesting microphone permission...',
    listeningPrompt: 'Listening in English... Speak clearly.',
    processingPrompt: 'Processing recognized speech...',
    readyPrompt: 'Command recognized. Review details below and confirm.',
    tapToStart: 'Tap Microphone to Speak',
    tapToStop: 'Stop Listening',
    spokenLabel: 'Recognized Text (Editable):',
    inputPlaceholder: 'Recognized speech appears here — or type a command manually',
    examplesLabel: 'Example English commands (tap to test):',
    examples: [
      'Add 20 biscuit packets with expiry date 15 January 2027.',
      'Add a new product.',
      'Show expired products.',
      'Show products expiring in seven days.',
      'Search for milk packets.',
      'Show available stock.',
      'Update biscuit quantity to 50.',
      'Show low stock products.',
      'Show purchase history.'
    ],
    confirmBtn: 'Confirm & Execute',
    cancelBtn: 'Cancel',
    closeBtn: 'Close',
    unsupportedNotice:
      'Live browser speech recognition (Web Speech API) is unavailable in this browser. Chrome or Edge supports live voice input; manual text entry and examples still work.',
    micDeniedError:
      'Microphone permission was denied. Allow microphone access in browser settings or type your command below.',
    micNotFoundError:
      'No microphone device was detected. Connect a microphone or type your command manually below.',
    micGenericError:
      'Could not complete speech recognition. Try speaking again or type your command below.'
  },
  'kn-IN': {
    code: 'kn-IN',
    label: 'Kannada',
    nativeLabel: 'ಕನ್ನಡ',
    title: 'ಬಹುಭಾಷಾ ಧ್ವನಿ ಸಹಾಯಕ',
    privacyNote: 'ನೀವು ಕ್ಲಿಕ್ ಮಾಡಿದಾಗ ಮಾತ್ರ ಮೈಕ್ ಆನ್ ಆಗುತ್ತದೆ. ಧ್ವನಿಯನ್ನು ರೆಕಾರ್ಡ್ ಅಥವಾ ಸೇವ್ ಮಾಡಲಾಗುವುದಿಲ್ಲ.',
    welcome:
      'ಭಾಷೆಯನ್ನು ಆರಿಸಿ, ಮೈಕ್ರೊಫೋನ್ ಒತ್ತಿ ಮಾತನಾಡಿ. ದೃಢೀಕರಿಸುವ ಮೊದಲು ಗುರುತಿಸಿದ ಮಾಹಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.',
    requestingPermission: 'ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ಕೇಳಲಾಗುತ್ತಿದೆ...',
    listeningPrompt: 'ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿಸಿಕೊಳ್ಳಲಾಗುತ್ತಿದೆ... ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ.',
    processingPrompt: 'ಮಾತನಾಡಿದ ಆಜ್ಞೆಯನ್ನು ವಿಶ್ಲೇಷಿಸಲಾಗುತ್ತಿದೆ...',
    readyPrompt: 'ಆಜ್ಞೆ ಗುರುತಿಸಲಾಗಿದೆ. ಕೆಳಗೆ ಪರಿಶೀಲಿಸಿ ದೃಢೀಕರಿಸಿ.',
    tapToStart: 'ಮಾತನಾಡಲು ಮೈಕ್ ಒತ್ತಿರಿ',
    tapToStop: 'ನಿಲ್ಲಿಸಿ',
    spokenLabel: 'ಗುರುತಿಸಿದ ಪಠ್ಯ (ತಿದ್ದುಪಡಿ ಮಾಡಬಹುದು):',
    inputPlaceholder: 'ಗುರುತಿಸಿದ ಮಾತು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ (ಅಥವಾ ಟೈಪ್ ಮಾಡಿ)',
    examplesLabel: 'ಕನ್ನಡ ಉದಾಹರಣೆ ಆಜ್ಞೆಗಳು:',
    examples: [
      '20 ಬಿಸ್ಕತ್ ಪ್ಯಾಕೆಟ್ ಅವಧಿ ಮುಗಿಯುವ ದಿನಾಂಕ 15 ಜನವರಿ 2027 ಸೇರಿಸಿ.',
      'ಹೊಸ ಉತ್ಪನ್ನವನ್ನು ಸೇರಿಸಿ.',
      'ಅವಧಿ ಮುಗಿದ ಉತ್ಪನ್ನಗಳನ್ನು ತೋರಿಸಿ.',
      'ಏಳು ದಿನಗಳಲ್ಲಿ ಅವಧಿ ಮುಗಿಯುವ ಉತ್ಪನ್ನಗಳನ್ನು ತೋರಿಸಿ.',
      'ಹಾಲಿನ ಪ್ಯಾಕೆಟ್‌ಗಳನ್ನು ಹುಡುಕಿ.',
      'ಲಭ್ಯವಿರುವ ಸ್ಟಾಕ್ ತೋರಿಸಿ.',
      'ಬಿಸ್ಕತ್ ಪ್ರಮಾಣವನ್ನು 50ಕ್ಕೆ ಬದಲಾಯಿಸಿ.',
      'ಕಡಿಮೆ ಸ್ಟಾಕ್ ಇರುವ ಉತ್ಪನ್ನಗಳನ್ನು ತೋರಿಸಿ.'
    ],
    confirmBtn: 'ದೃಢೀಕರಿಸಿ',
    cancelBtn: 'ರದ್ದುಮಾಡಿ',
    closeBtn: 'ಮುಚ್ಚಿ',
    unsupportedNotice:
      'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಲೈವ್ ವಾಯ್ಸ್ ರೆಕಗ್ನಿಷನ್ ಬೆಂಬಲಿತವಾಗಿಲ್ಲ (Chrome / Edge ಬಳಸಿ). ಕೆಳಗೆ ಟೈಪ್ ಮಾಡುವ ಮೂಲಕ ಅಥವಾ ಉದಾಹರಣೆಗಳನ್ನು ಬಳಸಿ ಮುಂದುವರಿಯಬಹುದು.',
    micDeniedError:
      'ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ ಅನುಮತಿ ನೀಡಿ ಅಥವಾ ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.',
    micNotFoundError:
      'ಮೈಕ್ರೊಫೋನ್ ಪತ್ತೆಯಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಮೈಕ್ ಸಂಪರ್ಕಿಸಿ ಅಥವಾ ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.',
    micGenericError: 'ಧ್ವನಿ ಗುರುತಿಸುವಲ್ಲಿ ದೋಷ ಉಂಟಾಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.'
  },
  'hi-IN': {
    code: 'hi-IN',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    title: 'बहुभाषी वॉयस असिस्टेंट',
    privacyNote: 'माइक केवल आपके क्लिक करने पर शुरू होता है। कोई भी ऑडियो रिकॉर्डिंग सेव नहीं की जाती।',
    welcome:
      'भाषा चुनें, माइक बटन दबाएं और अपना इन्वेंटरी कमांड बोलें। सेव करने से पहले विवरण जाँचें और पुष्टि करें।',
    requestingPermission: 'माइक्रोफ़ोन की अनुमति माँगी जा रही है...',
    listeningPrompt: 'हिन्दी में सुन रहे हैं... कृपया साफ़ बोलें।',
    processingPrompt: 'बोले गए कमांड को प्रोसेस किया जा रहा है...',
    readyPrompt: 'कमांड पहचाना गया। नीचे विवरण जाँचें और पुष्टि करें।',
    tapToStart: 'बोलने के लिए माइक दबाएं',
    tapToStop: 'सुनना बंद करें',
    spokenLabel: 'पहचाना गया टेक्स्ट (संपादन योग्य):',
    inputPlaceholder: 'पहचाना गया टेक्स्ट यहाँ दिखेगा — या मैन्युअल रूप से लिखें',
    examplesLabel: 'हिन्दी उदाहरण कमांड:',
    examples: [
      '20 बिस्कुट पैकेट एक्सपायरी डेट 15 जनवरी 2027 जोड़ें।',
      'नया उत्पाद जोड़ें।',
      'एक्सपायर हो चुके उत्पाद दिखाएं।',
      'सात दिनों में एक्सपायर होने वाले उत्पाद दिखाएं।',
      'दूध के पैकेट खोजें।',
      'उपलब्ध स्टॉक दिखाएं।',
      'बिस्कुट की मात्रा 50 करें।',
      'कम स्टॉक वाले उत्पाद दिखाएं।'
    ],
    confirmBtn: 'पुष्टि करें',
    cancelBtn: 'रद्द करें',
    closeBtn: 'बंद करें',
    unsupportedNotice:
      'इस ब्राउज़र में लाइव स्पीच रिकग्निशन (Web Speech API) उपलब्ध नहीं है। लाइव वॉइस के लिए Chrome या Edge उपयोग करें; मैन्युअल टाइपिंग और उदाहरण काम करते रहेंगे।',
    micDeniedError:
      'माइक्रोफ़ोन अनुमति नहीं मिली। ब्राउज़र सेटिंग्स में अनुमति दें या नीचे कमांड टाइप करें।',
    micNotFoundError:
      'कोई माइक्रोफ़ोन नहीं मिला। कृपया माइक जोड़ें या नीचे मैन्युअल रूप से लिखें।',
    micGenericError: 'आवाज़ पहचानने में समस्या आई। कृपया पुनः प्रयास करें या नीचे टाइप करें।'
  }
};

function getInitialVoiceLanguage(): VoiceLanguage {
  try {
    const saved = localStorage.getItem(VOICE_LANG_STORAGE_KEY);
    if (saved === 'en-IN' || saved === 'kn-IN' || saved === 'hi-IN') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'en-IN';
}

function getSpeechRecognitionCtor(): any {
  if (typeof window === 'undefined') return null;
  return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;
}

interface DraftItemForm {
  name: string;
  category: FoodCategory;
  quantity: number;
  unit: string;
  storageLocation: StorageLocation;
  expiryDate: string;
  price: number;
}

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  currentDate,
  foodItems,
  onAddItem,
  onUpdateQuantity,
  onNavigate
}) => {
  const [language, setLanguage] = useState<VoiceLanguage>(getInitialVoiceLanguage);
  const [status, setStatus] = useState<RecognitionStatus>('idle');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [parsedResult, setParsedResult] = useState<ParsedVoiceCommand | null>(null);
  const [audioFeedbackEnabled, setAudioFeedbackEnabled] = useState(true);
  const [assistantMessage, setAssistantMessage] = useState<string>(
    LANGUAGE_CONFIG[getInitialVoiceLanguage()].welcome
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);

  // Editable product draft for ADD_ITEM confirmation
  const [draftItem, setDraftItem] = useState<DraftItemForm | null>(null);

  // Editable quantity adjustment draft for UPDATE_QUANTITY confirmation
  const [draftTargetItemId, setDraftTargetItemId] = useState<string>('');
  const [draftTargetQty, setDraftTargetQty] = useState<number>(1);
  const [draftQtyMode, setDraftQtyMode] = useState<'set' | 'deduct'>('set');

  const recognitionRef = useRef<any>(null);
  const transcriptRef = useRef<string>('');
  const copy = LANGUAGE_CONFIG[language];
  const speechSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);

  const activeInventory = useMemo(
    () => foodItems.filter(i => i.status === 'active' && i.quantity > 0),
    [foodItems]
  );

  useEffect(() => {
    return () => {
      stopListening(false);
    };
  }, []);

  const speakText = (text: string, targetLang: VoiceLanguage = language) => {
    if (!audioFeedbackEnabled || typeof window === 'undefined' || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = targetLang;
      utterance.rate = 1.0;

      const voices = window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        const langPrefix = targetLang.split('-')[0].toLowerCase();
        const matchingVoice =
          voices.find(v => v.lang.toLowerCase() === targetLang.toLowerCase()) ||
          voices.find(v => v.lang.toLowerCase().startsWith(langPrefix));
        if (matchingVoice) {
          utterance.voice = matchingVoice;
        }
      }

      window.speechSynthesis.speak(utterance);
    } catch {
      // ignore synthesis failure
    }
  };

  const stopListening = (finalizeIfTranscript = true) => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
      recognitionRef.current = null;
    }

    if (finalizeIfTranscript && transcriptRef.current.trim()) {
      setStatus('ready');
    } else if (!finalizeIfTranscript) {
      setStatus('idle');
    }
  };

  const applyParsedCommand = (parsed: ParsedVoiceCommand, activeLang: VoiceLanguage) => {
    setParsedResult(parsed);
    setAssistantMessage(parsed.responseSpeech);

    if (parsed.type === 'ADD_ITEM' && parsed.itemData) {
      setDraftItem({
        name: parsed.itemData.name,
        category: parsed.itemData.category,
        quantity: parsed.itemData.quantity,
        unit: parsed.itemData.unit,
        storageLocation: parsed.itemData.storageLocation,
        expiryDate: parsed.itemData.expiryDate,
        price: parsed.itemData.price
      });
    } else {
      setDraftItem(null);
    }

    if (parsed.type === 'UPDATE_QUANTITY') {
      setDraftTargetItemId(parsed.matchedItemId || activeInventory[0]?.id || '');
      setDraftTargetQty(parsed.targetQuantity ?? 1);
      setDraftQtyMode(parsed.quantityMode || 'set');
    }

    if (parsed.type === 'UNKNOWN') {
      setStatus('idle');
    } else {
      setStatus('ready');
    }

    speakText(parsed.responseSpeech, activeLang);
  };

  const handleProcessCommand = (text: string, activeLang: VoiceLanguage = language) => {
    const trimmed = text.trim();
    if (!trimmed) {
      setParsedResult(null);
      setDraftItem(null);
      setStatus('idle');
      setAssistantMessage(LANGUAGE_CONFIG[activeLang].welcome);
      return;
    }
    setStatus('processing');
    const parsed = parseVoiceCommand(trimmed, currentDate, foodItems, activeLang);
    applyParsedCommand(parsed, activeLang);
  };

  const handleLanguageChange = (newLang: VoiceLanguage) => {
    stopListening(false);
    setLanguage(newLang);
    setErrorMessage(null);
    try {
      localStorage.setItem(VOICE_LANG_STORAGE_KEY, newLang);
    } catch {
      // ignore storage errors
    }

    if (liveTranscript.trim()) {
      handleProcessCommand(liveTranscript, newLang);
    } else {
      setParsedResult(null);
      setDraftItem(null);
      setStatus('idle');
      setAssistantMessage(LANGUAGE_CONFIG[newLang].welcome);
    }
  };

  const handleResetDraft = () => {
    stopListening(false);
    transcriptRef.current = '';
    setLiveTranscript('');
    setParsedResult(null);
    setDraftItem(null);
    setErrorMessage(null);
    setStatus('idle');
    setAssistantMessage(copy.welcome);
  };

  const startListening = async () => {
    if (status === 'listening' || status === 'requesting_permission') {
      stopListening(true);
      if (transcriptRef.current.trim()) {
        handleProcessCommand(transcriptRef.current, language);
      } else {
        setStatus('idle');
        setAssistantMessage(copy.welcome);
      }
      return;
    }

    const SpeechRecognition = getSpeechRecognitionCtor();
    if (!SpeechRecognition) {
      setStatus('error');
      setErrorMessage(copy.unsupportedNotice);
      return;
    }

    setErrorMessage(null);
    setParsedResult(null);
    setDraftItem(null);
    setLiveTranscript('');
    transcriptRef.current = '';
    setStatus('requesting_permission');
    setAssistantMessage(copy.requestingPermission);

    // Explicitly request mic permission on click and immediately stop stream tracks so NO audio is recorded or stored.
    if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(track => track.stop());
      } catch (permErr: any) {
        setStatus('error');
        if (permErr?.name === 'NotAllowedError' || permErr?.name === 'PermissionDeniedError') {
          setErrorMessage(copy.micDeniedError);
        } else if (permErr?.name === 'NotFoundError' || permErr?.name === 'DevicesNotFoundError') {
          setErrorMessage(copy.micNotFoundError);
        } else {
          setErrorMessage(copy.micGenericError);
        }
        return;
      }
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;
      recognition.lang = language;

      recognition.onstart = () => {
        setStatus('listening');
        setAssistantMessage(copy.listeningPrompt);
      };

      recognition.onresult = (event: any) => {
        let transcript = '';
        let hasFinal = false;
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            hasFinal = true;
          }
        }
        const cleaned = transcript.trim();
        if (cleaned) {
          transcriptRef.current = cleaned;
          setLiveTranscript(cleaned);
          if (hasFinal) {
            setStatus('processing');
            const parsed = parseVoiceCommand(cleaned, currentDate, foodItems, language);
            setParsedResult(parsed);
            setAssistantMessage(parsed.responseSpeech);
            if (parsed.type === 'ADD_ITEM' && parsed.itemData) {
              setDraftItem({
                name: parsed.itemData.name,
                category: parsed.itemData.category,
                quantity: parsed.itemData.quantity,
                unit: parsed.itemData.unit,
                storageLocation: parsed.itemData.storageLocation,
                expiryDate: parsed.itemData.expiryDate,
                price: parsed.itemData.price
              });
            }
            if (parsed.type === 'UPDATE_QUANTITY') {
              setDraftTargetItemId(parsed.matchedItemId || activeInventory[0]?.id || '');
              setDraftTargetQty(parsed.targetQuantity ?? 1);
              setDraftQtyMode(parsed.quantityMode || 'set');
            }
            setStatus('listening');
          }
        }
      };

      recognition.onerror = (err: any) => {
        if (err?.error === 'no-speech') return;
        stopListening(false);
        setStatus('error');
        if (err?.error === 'not-allowed' || err?.error === 'service-not-allowed') {
          setErrorMessage(copy.micDeniedError);
        } else if (err?.error === 'audio-capture') {
          setErrorMessage(copy.micNotFoundError);
        } else {
          setErrorMessage(copy.micGenericError);
        }
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        if (transcriptRef.current.trim()) {
          handleProcessCommand(transcriptRef.current, language);
        } else {
          setStatus(prev => (prev === 'error' ? 'error' : 'idle'));
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      stopListening(false);
      setStatus('error');
      setErrorMessage(copy.micGenericError);
    }
  };

  const handleConfirmAction = async () => {
    if (!parsedResult || isExecuting) return;
    stopListening(false);
    setIsExecuting(true);
    setErrorMessage(null);

    try {
      if (parsedResult.type === 'ADD_ITEM' && draftItem) {
        if (!draftItem.name.trim()) {
          setErrorMessage('Please enter a valid product name before saving.');
          setIsExecuting(false);
          return;
        }
        await onAddItem({
          userId: '',
          purchaseDate: currentDate,
          name: draftItem.name.trim(),
          category: draftItem.category,
          quantity: Math.max(1, Number(draftItem.quantity) || 1),
          purchasedQuantity: Math.max(1, Number(draftItem.quantity) || 1),
          unit: draftItem.unit,
          storageLocation: draftItem.storageLocation,
          expiryDate: draftItem.expiryDate || currentDate,
          expirySource: 'manufacturer',
          price: Math.max(0, Number(draftItem.price) || 0)
        });
        try {
          confetti({ particleCount: 30, spread: 45, origin: { y: 0.7 } });
        } catch {
          // ignore confetti failure
        }
        setStatus('success');
        setAssistantMessage(
          language === 'kn-IN'
            ? `${draftItem.name} ಯಶಸ್ವಿಯಾಗಿ ಸ್ಟಾಕ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ.`
            : language === 'hi-IN'
            ? `${draftItem.name} सफलतापूर्वक इन्वेंटरी में जोड़ दिया गया है।`
            : `Added ${draftItem.name} (${draftItem.quantity} ${draftItem.unit}) to inventory.`
        );
        window.setTimeout(() => {
          onClose();
          onNavigate('inventory', { inventoryStatus: 'all', searchQuery: '' });
        }, 650);
        return;
      }

      if (parsedResult.type === 'UPDATE_QUANTITY') {
        const matched = activeInventory.find(i => i.id === draftTargetItemId);
        if (!matched) {
          setStatus('error');
          setErrorMessage(
            language === 'kn-IN'
              ? 'ಸಕ್ರಿಯ ಸ್ಟಾಕ್‌ನಲ್ಲಿ ಹೊಂದಾಣಿಕೆಯಾಗುವ ಉತ್ಪನ್ನ ಕಂಡುಬಂದಿಲ್ಲ.'
              : language === 'hi-IN'
              ? 'सक्रिय इन्वेंटरी में कोई मेल खाने वाला उत्पाद नहीं मिला।'
              : 'No matching active product found in inventory. Select a product from the dropdown.'
          );
          setIsExecuting(false);
          return;
        }
        await onUpdateQuantity(matched, Math.max(0, Number(draftTargetQty) || 0), draftQtyMode);
        setStatus('success');
        setAssistantMessage(
          language === 'kn-IN'
            ? `${matched.name} ಪ್ರಮಾಣವನ್ನು ನವೀಕರಿಸಲಾಗಿದೆ.`
            : language === 'hi-IN'
            ? `${matched.name} की मात्रा अपडेट कर दी गई है।`
            : `Updated ${matched.name} stock quantity successfully.`
        );
        window.setTimeout(() => {
          onClose();
          onNavigate('inventory', { searchQuery: matched.name, inventoryStatus: 'all' });
        }, 650);
        return;
      }

      if (parsedResult.type === 'SEARCH_ITEM') {
        const q = parsedResult.targetItemName || liveTranscript;
        setStatus('success');
        onClose();
        onNavigate('inventory', { searchQuery: q, inventoryStatus: 'all' });
        return;
      }

      if (parsedResult.type === 'NAVIGATE' && parsedResult.navigateTarget) {
        setStatus('success');
        onClose();
        if (parsedResult.navigateTarget === 'expiry') {
          onNavigate('expiry', { expiryBucket: parsedResult.expiryBucket || 'all' });
        } else if (parsedResult.navigateTarget === 'inventory') {
          onNavigate('inventory', {
            inventoryStatus: parsedResult.inventoryStatus || 'all',
            searchQuery: ''
          });
        } else {
          onNavigate(parsedResult.navigateTarget);
        }
      }
    } catch (err: any) {
      setStatus('error');
      setErrorMessage(err?.message || 'Could not execute voice command.');
    } finally {
      setIsExecuting(false);
    }
  };

  if (!isOpen) return null;

  const isListening = status === 'listening';
  const isRequesting = status === 'requesting_permission';

  const statusBadge = (() => {
    switch (status) {
      case 'requesting_permission':
        return { label: 'Requesting Mic...', cls: 'bg-amber-100 text-amber-800 border-amber-200' };
      case 'listening':
        return { label: 'Listening Live', cls: 'bg-rose-100 text-rose-800 border-rose-200' };
      case 'processing':
        return { label: 'Processing', cls: 'bg-sky-100 text-sky-800 border-sky-200' };
      case 'ready':
        return { label: 'Ready to Confirm', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
      case 'success':
        return { label: 'Completed', cls: 'bg-emerald-600 text-white border-emerald-700' };
      case 'error':
        return { label: 'Attention Needed', cls: 'bg-rose-100 text-rose-800 border-rose-200' };
      default:
        return { label: 'Idle', cls: 'bg-slate-100 text-slate-700 border-slate-200' };
    }
  })();

  const getNavigateSummaryLabel = () => {
    if (!parsedResult) return '';
    if (parsedResult.type === 'SEARCH_ITEM') {
      return `Search Inventory for "${parsedResult.targetItemName}"`;
    }
    switch (parsedResult.navigateTarget) {
      case 'add_grocery':
        return 'Open Add Packaged Product Page';
      case 'expiry':
        return parsedResult.expiryBucket === 'expired'
          ? 'Open Expiry Management (Expired Products)'
          : parsedResult.expiryBucket === 'within_7'
          ? 'Open Expiry Management (Expiring Within 7 Days)'
          : 'Open Expiry Tracking Page';
      case 'inventory':
        return parsedResult.inventoryStatus === 'low_stock'
          ? 'Open Inventory (Low Stock Products)'
          : 'Open Inventory Management (Available Stock)';
      case 'purchase_history':
        return 'Open Purchase & Suppliers History';
      case 'waste':
        return 'Open Business Inventory Reports';
      default:
        return 'Navigate to Page';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-emerald-200 overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-700 via-teal-700 to-sky-700 px-5 py-3.5 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
              <Mic className="w-4 h-4 text-[#ffd200]" />
            </span>
            <div>
              <h3 className="font-bold text-white text-sm leading-tight">{copy.title}</h3>
              <p className="text-[11px] text-emerald-100">
                Kannada (ಕನ್ನಡ) · English · Hindi (हिन्दी)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAudioFeedbackEnabled(!audioFeedbackEnabled)}
              className="p-1.5 text-white/85 hover:text-white hover:bg-white/15 rounded-lg transition-colors cursor-pointer"
              title={audioFeedbackEnabled ? 'Spoken response enabled' : 'Muted'}
              aria-label="Toggle voice response audio"
            >
              {audioFeedbackEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                stopListening(false);
                onClose();
              }}
              className="p-1.5 text-white/85 hover:text-white hover:bg-white/15 rounded-lg transition-colors cursor-pointer"
              aria-label="Close voice assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 space-y-4 text-xs overflow-y-auto flex-1">
          {/* Language Selection + Status */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-gradient-to-r from-emerald-50 via-teal-50 to-sky-50 border border-emerald-200 rounded-xl p-2.5">
            <div className="flex items-center gap-2 flex-1">
              <div className="flex items-center gap-1.5 text-emerald-900 font-semibold shrink-0">
                <Languages className="w-4 h-4 text-teal-600" />
                <span>Language:</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 flex-1">
                {(['kn-IN', 'en-IN', 'hi-IN'] as VoiceLanguage[]).map(langCode => {
                  const cfg = LANGUAGE_CONFIG[langCode];
                  const isSelected = language === langCode;
                  return (
                    <button
                      key={langCode}
                      type="button"
                      onClick={() => handleLanguageChange(langCode)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer text-center ${
                        isSelected
                          ? 'bg-emerald-700 text-white shadow-xs'
                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {cfg.nativeLabel}
                    </button>
                  );
                })}
              </div>
            </div>
            <span
              className={`self-start sm:self-center px-2.5 py-1 rounded-md border text-[11px] font-semibold shrink-0 ${statusBadge.cls}`}
            >
              {statusBadge.label}
            </span>
          </div>

          {!speechSupported && (
            <div className="flex items-start gap-2 p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <span>{copy.unsupportedNotice}</span>
            </div>
          )}

          {/* Microphone Control */}
          <div className="flex flex-col items-center justify-center py-1 gap-2">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={startListening}
                disabled={isRequesting}
                className={`w-16 h-16 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-md disabled:opacity-60 ${
                  isListening
                    ? 'bg-gradient-to-br from-rose-500 to-orange-500 text-white ring-4 ring-rose-200 animate-pulse'
                    : 'bg-gradient-to-br from-emerald-600 via-teal-600 to-sky-600 text-white hover:brightness-110 ring-4 ring-emerald-100'
                }`}
                title={isListening ? copy.tapToStop : copy.tapToStart}
                aria-label={isListening ? copy.tapToStop : copy.tapToStart}
              >
                {isRequesting ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : isListening ? (
                  <MicOff className="w-6 h-6" />
                ) : (
                  <Mic className="w-6 h-6" />
                )}
              </button>

              {isListening && (
                <button
                  type="button"
                  onClick={() => {
                    stopListening(true);
                    if (transcriptRef.current.trim()) {
                      handleProcessCommand(transcriptRef.current, language);
                    } else {
                      setStatus('idle');
                      setAssistantMessage(copy.welcome);
                    }
                  }}
                  className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>{copy.tapToStop}</span>
                </button>
              )}
            </div>
            <p className="text-xs font-semibold text-slate-700 text-center">
              {isRequesting
                ? copy.requestingPermission
                : isListening
                ? copy.listeningPrompt
                : copy.tapToStart}
            </p>
            <p className="text-[11px] text-slate-500 text-center">{copy.privacyNote}</p>
          </div>

          {/* Assistant Feedback */}
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-slate-800 leading-relaxed text-xs flex items-start gap-2">
            {status === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <Mic className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
            )}
            <span>{assistantMessage}</span>
          </div>

          {/* Recognized Text Input (Editable Fallback & Transcript Display) */}
          <div>
            <label
              htmlFor="voice-recognized-text"
              className="block text-[11px] font-semibold text-slate-600 mb-1"
            >
              {copy.spokenLabel}
            </label>
            <input
              id="voice-recognized-text"
              type="text"
              placeholder={isListening ? copy.listeningPrompt : copy.inputPlaceholder}
              value={liveTranscript}
              onChange={e => {
                transcriptRef.current = e.target.value;
                setLiveTranscript(e.target.value);
                handleProcessCommand(e.target.value, language);
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {errorMessage && (
            <div className="flex items-start gap-2 p-2.5 bg-rose-50 text-rose-800 rounded-lg text-xs border border-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Confirmation Card: Voice-Based Product Entry (Editable Form Before Saving) */}
          {parsedResult?.type === 'ADD_ITEM' && draftItem && (
            <div className="p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-xl space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-bold text-emerald-900 text-xs">
                  <PackagePlus className="w-4 h-4 text-emerald-700" />
                  <span>Review &amp; Edit Product Details Before Saving</span>
                </div>
                <span className="text-[11px] font-medium text-emerald-700">Voice Entry</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Product Name
                  </label>
                  <input
                    type="text"
                    value={draftItem.name}
                    onChange={e => setDraftItem({ ...draftItem, name: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={draftItem.quantity}
                    onChange={e =>
                      setDraftItem({
                        ...draftItem,
                        quantity: Math.max(1, parseFloat(e.target.value) || 1)
                      })
                    }
                    className="w-full px-2.5 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Unit
                  </label>
                  <select
                    value={draftItem.unit}
                    onChange={e => setDraftItem({ ...draftItem, unit: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs"
                  >
                    {PACKAGED_UNITS.map(u => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Expiry Date
                  </label>
                  <input
                    type="date"
                    value={draftItem.expiryDate}
                    onChange={e => setDraftItem({ ...draftItem, expiryDate: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={draftItem.category}
                    onChange={e =>
                      setDraftItem({ ...draftItem, category: e.target.value as FoodCategory })
                    }
                    className="w-full px-2.5 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs"
                  >
                    {PACKAGED_CATEGORIES.map(c => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Storage Location
                  </label>
                  <select
                    value={draftItem.storageLocation}
                    onChange={e =>
                      setDraftItem({
                        ...draftItem,
                        storageLocation: e.target.value as StorageLocation
                      })
                    }
                    className="w-full px-2.5 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs"
                  >
                    {BUSINESS_STORAGE_LOCATIONS.map(loc => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Estimated Price (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={draftItem.price}
                    onChange={e =>
                      setDraftItem({
                        ...draftItem,
                        price: Math.max(0, parseFloat(e.target.value) || 0)
                      })
                    }
                    className="w-full px-2.5 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs tabular-nums"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleResetDraft}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs cursor-pointer"
                >
                  {copy.cancelBtn}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAction}
                  disabled={isExecuting}
                  className="px-4 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{copy.confirmBtn}</span>
                </button>
              </div>
            </div>
          )}

          {/* Confirmation Card: Update Quantity */}
          {parsedResult?.type === 'UPDATE_QUANTITY' && (
            <div className="p-3.5 bg-sky-50/80 border border-sky-200 rounded-xl space-y-3">
              <div className="flex items-center gap-1.5 font-bold text-sky-900 text-xs">
                <SlidersHorizontal className="w-4 h-4 text-sky-700" />
                <span>Confirm Stock Quantity Update</span>
              </div>

              {activeInventory.length === 0 ? (
                <p className="text-xs text-rose-700">
                  No active stock batches found in inventory to update.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Inventory Product
                    </label>
                    <select
                      value={draftTargetItemId}
                      onChange={e => setDraftTargetItemId(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-sky-300 rounded-lg text-xs"
                    >
                      {activeInventory.map(item => (
                        <option key={item.id} value={item.id}>
                          {item.name} (Current: {item.quantity} {item.unit})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      {draftQtyMode === 'set' ? 'New Quantity' : 'Deduct Quantity'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={draftTargetQty}
                      onChange={e =>
                        setDraftTargetQty(Math.max(0, parseFloat(e.target.value) || 0))
                      }
                      className="w-full px-2.5 py-1.5 bg-white border border-sky-300 rounded-lg text-xs tabular-nums"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleResetDraft}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs cursor-pointer"
                >
                  {copy.cancelBtn}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAction}
                  disabled={isExecuting || activeInventory.length === 0}
                  className="px-4 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{copy.confirmBtn}</span>
                </button>
              </div>
            </div>
          )}

          {/* Confirmation Card: Navigation & Search */}
          {(parsedResult?.type === 'NAVIGATE' || parsedResult?.type === 'SEARCH_ITEM') && (
            <div className="p-3.5 bg-teal-50/80 border border-teal-200 rounded-xl space-y-2.5">
              <div className="flex items-center gap-2 text-teal-950 font-bold text-xs">
                {parsedResult.type === 'SEARCH_ITEM' ? (
                  <Search className="w-4 h-4 text-teal-700 shrink-0" />
                ) : (
                  <Navigation className="w-4 h-4 text-teal-700 shrink-0" />
                )}
                <span>{getNavigateSummaryLabel()}</span>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleResetDraft}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs cursor-pointer"
                >
                  {copy.cancelBtn}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAction}
                  disabled={isExecuting}
                  className="px-4 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{copy.confirmBtn}</span>
                </button>
              </div>
            </div>
          )}

          {/* Localized Example Commands */}
          <div className="pt-2 border-t border-slate-100">
            <span className="text-[11px] font-semibold text-slate-500 block mb-2">
              {copy.examplesLabel}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {copy.examples.map(example => (
                <button
                  key={example}
                  type="button"
                  onClick={() => {
                    stopListening(false);
                    transcriptRef.current = example;
                    setLiveTranscript(example);
                    setErrorMessage(null);
                    handleProcessCommand(example, language);
                  }}
                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-900 border border-slate-200 text-slate-700 rounded-lg text-[11px] transition-colors cursor-pointer text-left"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 px-5 py-3 border-t border-slate-100 shrink-0 bg-slate-50/70">
          <button
            type="button"
            onClick={() => {
              stopListening(false);
              onClose();
            }}
            className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200/70 rounded-lg cursor-pointer"
          >
            {copy.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
