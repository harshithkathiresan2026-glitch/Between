import { useState, useRef, useEffect } from 'react'
import './App.css'
import { postJson } from './api'
import Results from './Results'
import StationInput from './StationInput'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:5000'

const translations = {
  en: {
    caption: 'A LITTLE MORE CERTAINTY',
    back: 'Back to home',
    eyebrow: 'A LITTLE PREPARATION GOES A LONG WAY',
    title1: 'Be there',
    title2: 'when it',
    title3: 'matters.',
    description: 'An exam, an interview or your first day somewhere new. See how trains on your route have performed in the past, so you can plan with a little more confidence.',
    plan: 'Plan a trip ↗',
    heroNote: 'Thoughtful planning, backed by past train journeys in Chennai.',
    cardLabel: 'A JOURNEY, FROM HERE TO THERE',
    start: 'YOUR STARTING POINT',
    startSub: 'Where the day begins',
    destination: 'YOUR DESTINATION',
    destinationSub: 'Where you need to be',
    cardMessage: "It's not just about the journey.",
    cardSub: "It's about being there.",
    cardFooter: 'INSIGHTS FROM PAST JOURNEYS',
    city: 'CHENNAI, INDIA',
    heading: 'Where do you need to',
    headingEm: 'be?',
    subheading: 'Tell BETWEEN where you are travelling from, where you need to go, and when you need to arrive.',
    chatWelcome: "Hi! I'm BETWEEN. I'll help you understand how trains on your route have performed in the past, so you can plan with a little more confidence.",
    chatPrompt: 'Tell me about your journey. For example, you can say: "I have an interview at 10 AM and I am travelling from Tambaram to Egmore."',
    placeholder: 'Type your message here...',
    send: 'Send',
    listening: 'Listening...',
    mic: 'Speak',
    stopMic: 'Stop listening',
    voiceUnavailable: 'Voice input is not supported in this browser. Try Chrome.',
    chatError: 'I could not connect to BETWEEN. Please check that the backend is running and try again.',
    thinking: 'BETWEEN is thinking...',
    speak: 'Read aloud',
    stopSpeaking: 'Stop speaking',
    newJourney: 'Start a new journey',
    historicalNote: 'BETWEEN uses historical train data, not live train status. These insights are estimates, not a guarantee of arrival.',
    footer: 'Made for the journeys that matter.',
    language: 'Language',
  },

  ta: {
    caption: 'இன்னும் கொஞ்சம் நம்பிக்கை',
    back: 'முகப்புக்குத் திரும்பு',
    eyebrow: 'சிறிய தயாரிப்பு பெரிய மாற்றத்தைத் தரும்',
    title1: 'முக்கியமான',
    title2: 'நேரத்தில்',
    title3: 'சென்றடையுங்கள்.',
    description: 'தேர்வு, நேர்காணல் அல்லது புதிய இடத்தில் முதல் நாள். உங்கள் வழித்தடத்தில் ரயில்கள் கடந்த காலத்தில் எப்படிச் செயல்பட்டன என்பதை அறிந்து நம்பிக்கையுடன் திட்டமிடுங்கள்.',
    plan: 'பயணத்தைத் திட்டமிடு ↗',
    heroNote: 'சென்னையின் கடந்தகால ரயில் பயணத் தரவுகளின் அடிப்படையில்.',
    cardLabel: 'இங்கிருந்து அங்கே ஒரு பயணம்',
    start: 'புறப்படும் இடம்',
    startSub: 'உங்கள் பயணம் தொடங்கும் இடம்',
    destination: 'செல்ல வேண்டிய இடம்',
    destinationSub: 'நீங்கள் சென்றடைய வேண்டிய இடம்',
    cardMessage: 'பயணம் மட்டுமே முக்கியமல்ல.',
    cardSub: 'சரியான நேரத்தில் சென்றடைவதும் முக்கியம்.',
    cardFooter: 'கடந்தகால பயணத் தரவுகள்',
    city: 'சென்னை, இந்தியா',
    heading: 'நீங்கள் எங்கு',
    headingEm: 'செல்ல வேண்டும்?',
    subheading: 'நீங்கள் எங்கிருந்து புறப்படுகிறீர்கள், எங்கு செல்ல வேண்டும், எப்போது சென்றடைய வேண்டும் என்பதை BETWEEN-க்கு சொல்லுங்கள்.',
    chatWelcome: 'வணக்கம்! நான் BETWEEN. உங்கள் வழித்தடத்தில் ரயில்கள் கடந்த காலத்தில் எப்படிச் செயல்பட்டன என்பதைப் புரிந்துகொள்ளவும், நம்பிக்கையுடன் பயணத்தைத் திட்டமிடவும் உதவுகிறேன்.',
    chatPrompt: 'உங்கள் பயணத்தைப் பற்றிச் சொல்லுங்கள். உதாரணமாக: "எனக்கு காலை 10 மணிக்கு நேர்காணல் உள்ளது. நான் தாம்பரத்திலிருந்து எழும்பூருக்குச் செல்கிறேன்."',
    placeholder: 'உங்கள் செய்தியை இங்கே எழுதுங்கள்...',
    send: 'அனுப்பு',
    listening: 'கேட்டுக்கொண்டிருக்கிறது...',
    mic: 'பேசுங்கள்',
    stopMic: 'கேட்பதை நிறுத்து',
    voiceUnavailable: 'இந்த உலாவியில் குரல் உள்ளீடு ஆதரிக்கப்படவில்லை. Chrome-ஐ முயற்சிக்கவும்.',
    chatError: 'BETWEEN-ஐ இணைக்க முடியவில்லை. Backend இயங்குகிறதா எனச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.',
    thinking: 'BETWEEN யோசிக்கிறது...',
    speak: 'சத்தமாகப் படி',
    stopSpeaking: 'பேசுவதை நிறுத்து',
    newJourney: 'புதிய பயணத்தைத் தொடங்கு',
    historicalNote: 'BETWEEN கடந்தகால ரயில் தரவுகளைப் பயன்படுத்துகிறது; நேரடி ரயில் நிலையை அல்ல. இவை மதிப்பீடுகள் மட்டுமே; சென்றடையும் நேரத்திற்கான உத்தரவாதம் அல்ல.',
    footer: 'முக்கியமான பயணங்களுக்காக உருவாக்கப்பட்டது.',
    language: 'மொழி',
  },
}

function createSessionId() {
  return window.crypto?.randomUUID?.() ||
    `between-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function App() {
  const [page, setPage] = useState('home')
  const [language, setLanguage] = useState('en')

  // Chat states
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([])
  const [sessionId, setSessionId] = useState(createSessionId)
  const [chatLoading, setChatLoading] = useState(false)
  const [chatError, setChatError] = useState('')
  const [listening, setListening] = useState(false)

  // Journey analysis states
  const [origin, setOrigin] = useState('')
  const [destination, setDestination] = useState('')
  const [date, setDate] = useState('')
  const [deadline, setDeadline] = useState('')
  const [lastMile, setLastMile] = useState('0')
  const [rain, setRain] = useState('all')
  const [result, setResult] = useState(null)
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [analysisError, setAnalysisError] = useState('')

  const recognitionRef = useRef(null)
  const messagesEndRef = useRef(null)

  const t = translations[language]

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, chatLoading])

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop()
      window.speechSynthesis?.cancel()
    }
  }, [])

  const openJourney = () => {
    setPage('journey')
    setMessages([
      { role: 'assistant', content: t.chatWelcome },
      { role: 'assistant', content: t.chatPrompt },
    ])
    setMessage('')
    setChatError('')
    setSessionId(createSessionId())
  }

  const changeLanguage = (nextLanguage) => {
    setLanguage(nextLanguage)
    recognitionRef.current?.stop()
    window.speechSynthesis?.cancel()
    setListening(false)
  }

  const sendMessage = async (e) => {
    e?.preventDefault()

    const text = message.trim()
    if (!text || chatLoading) return

    setMessages((previous) => [
      ...previous,
      { role: 'user', content: text },
    ])

    setMessage('')
    setChatError('')
    setChatLoading(true)

    try {
      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          session_id: sessionId,
          language,
        }),
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || t.chatError)
      }

      setMessages((previous) => [
        ...previous,
        {
          role: 'assistant',
          content: data.response || t.chatError,
        },
      ])
    } catch (err) {
      setChatError(err.message || t.chatError)
    } finally {
      setChatLoading(false)
    }
  }

  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      setChatError(t.voiceUnavailable)
      return
    }

    if (listening) {
      recognitionRef.current?.stop()
      setListening(false)
      return
    }

    const recognition = new SpeechRecognition()

    recognition.lang = language === 'ta' ? 'ta-IN' : 'en-IN'
    recognition.interimResults = false
    recognition.continuous = false

    recognition.onstart = () => {
      setListening(true)
      setChatError('')
    }

    recognition.onresult = (event) => {
      const spokenText = event.results[0][0].transcript

      setMessage((previous) =>
        previous ? `${previous} ${spokenText}` : spokenText
      )
    }

    recognition.onerror = () => {
      setChatError(t.voiceUnavailable)
      setListening(false)
    }

    recognition.onend = () => setListening(false)

    recognitionRef.current = recognition
    recognition.start()
  }

  const speakMessage = (text) => {
    if (!window.speechSynthesis) return

    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = language === 'ta' ? 'ta-IN' : 'en-IN'
    utterance.rate = 0.95

    const voices = window.speechSynthesis.getVoices()

    const matchingVoice = voices.find((voice) =>
      voice.lang.toLowerCase().startsWith(language === 'ta' ? 'ta' : 'en')
    )

    if (matchingVoice) utterance.voice = matchingVoice

    window.speechSynthesis.speak(utterance)
  }

  const startOver = () => {
    recognitionRef.current?.stop()
    window.speechSynthesis?.cancel()

    setPage('home')
    setMessages([])
    setMessage('')
    setChatError('')
    setAnalysisError('')
    setResult(null)
    setSessionId(createSessionId())
    setListening(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    setPage('confirmation')
    setAnalysisLoading(true)
    setAnalysisError('')
    setResult(null)

    try {
      const { data } = await postJson('/api/analyse-journey', {
        origin,
        destination,
        deadline,
        last_mile_min: Number(lastMile) || 0,
        rain,
        max_options: 10,
      })

      if (!data) {
        throw new Error('The server sent an unexpected reply.')
      }

      setResult(data)
    } catch (err) {
      setAnalysisError(err.message)
    } finally {
      setAnalysisLoading(false)
    }
  }

  return (
    <main className="app">
      <nav className="navbar">
        <button className="brand" onClick={startOver}>
          BETWEEN<span>.</span>
        </button>

        <span className="nav-caption">{t.caption}</span>

        <div className="nav-actions">
          <label className="language-control">
            <span>{t.language}</span>

            <select
              value={language}
              onChange={(e) => changeLanguage(e.target.value)}
              aria-label="Choose language"
            >
              <option value="en">English</option>
              <option value="ta">தமிழ்</option>
            </select>
          </label>

          {page !== 'home' && (
            <button className="nav-button" onClick={startOver}>
              {t.back}
            </button>
          )}
        </div>
      </nav>

      {page === 'home' && (
        <section className="hero-section">
          <div className="hero-content">
            <p className="eyebrow">
              <span className="eyebrow-dot"></span>
              {t.eyebrow}
            </p>

            <h1>
              {t.title1}
              <br />
              {t.title2} <em>{t.title3}</em>
            </h1>

            <p className="hero-description">{t.description}</p>

            <button
              className="nav-button hero-cta"
              onClick={openJourney}
            >
              {t.plan}
            </button>

            <p className="hero-note">{t.heroNote}</p>
          </div>

          <div className="hero-card">
            <p className="card-label">{t.cardLabel}</p>

            <div className="journey-illustration">
              <div className="journey-line">
                <span className="station-dot"></span>
                <div className="line-track"></div>
                <span className="station-dot destination-dot"></span>
              </div>

              <div className="station-labels">
                <div>
                  <strong>{t.start}</strong>
                  <span>{t.startSub}</span>
                </div>

                <div className="destination-label">
                  <strong>{t.destination}</strong>
                  <span>{t.destinationSub}</span>
                </div>
              </div>
            </div>

            <div className="card-divider"></div>

            <p className="card-message">
              {t.cardMessage}
              <br />
              {t.cardSub}
            </p>

            <p className="card-submessage">{t.heroNote}</p>

            <div className="card-footer">
              <span>{t.cardFooter}</span>
              <span>{t.city}</span>
            </div>
          </div>
        </section>
      )}

      {page === 'journey' && (
        <section className="journey-page chat-page">
          <div className="journey-page-heading">
            <p className="eyebrow">{t.eyebrow}</p>

            <h1>
              {t.heading} <em>{t.headingEm}</em>
            </h1>

            <p>{t.subheading}</p>
          </div>

          <div className="chat-window">
            <div className="chat-header">
              <div className="chat-status-dot"></div>

              <div>
                <strong>BETWEEN</strong>
                <span>
                  {language === 'ta'
                    ? 'உங்கள் பயண உதவியாளர்'
                    : 'Your journey companion'}
                </span>
              </div>
            </div>

            <div className="chat-messages" aria-live="polite">
              {messages.map((item, index) => (
                <div
                  className={`chat-message ${
                    item.role === 'user'
                      ? 'user-message'
                      : 'assistant-message'
                  }`}
                  key={index}
                >
                  <p>{item.content}</p>

                  {item.role === 'assistant' && (
                    <button
                      type="button"
                      className="speak-button"
                      onClick={() => speakMessage(item.content)}
                      aria-label={t.speak}
                      title={t.speak}
                    >
                      <span aria-hidden="true">🔊</span> {t.speak}
                    </button>
                  )}
                </div>
              ))}

              {chatLoading && (
                <div className="chat-message assistant-message typing-message">
                  {t.thinking}
                  <span className="typing-dots">•••</span>
                </div>
              )}

              <div ref={messagesEndRef}></div>
            </div>

            {chatError && (
              <div className="chat-error" role="alert">
                {chatError}
              </div>
            )}

            <form className="chat-input-area" onSubmit={sendMessage}>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t.placeholder}
                rows={2}
                disabled={chatLoading}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    sendMessage()
                  }
                }}
              />

              <div className="chat-controls">
                <button
                  type="button"
                  className={`voice-button ${
                    listening ? 'listening' : ''
                  }`}
                  onClick={startListening}
                  disabled={chatLoading}
                >
                  <span aria-hidden="true">🎙️</span>
                  {listening ? t.listening : t.mic}
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={chatLoading || !message.trim()}
                >
                  {t.send} <span>↗</span>
                </button>
              </div>
            </form>
          </div>

          <p className="historical-note">{t.historicalNote}</p>

          <button className="restart-button" onClick={openJourney}>
            {t.newJourney}
          </button>

          <form className="journey-form" onSubmit={handleSubmit}>
            <StationInput
              label="Starting point"
              value={origin}
              onChange={setOrigin}
              placeholder="e.g. Tambaram"
            />

            <StationInput
              label="Destination"
              value={destination}
              onChange={setDestination}
              placeholder="e.g. Chennai Egmore"
            />

            <div className="form-row">
              <label>
                Travel date
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </label>

              <label>
                I need to arrive by
                <input
                  type="time"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  required
                />
              </label>
            </div>

            <div className="form-row">
              <label>
                Minutes from the station to your venue
                <input
                  type="number"
                  min="0"
                  value={lastMile}
                  onChange={(e) => setLastMile(e.target.value)}
                />
              </label>

              <label>
                Weather to check
                <select
                  value={rain}
                  onChange={(e) => setRain(e.target.value)}
                >
                  <option value="all">All days</option>
                  <option value="dry">Dry days</option>
                  <option value="rainy">Rainy days</option>
                </select>
              </label>
            </div>

            <button type="submit" className="primary-button">
              Check my journey <span>↗</span>
            </button>
          </form>
        </section>
      )}

      {page === 'confirmation' && (
        <Results
          query={{
            origin,
            destination,
            date,
            deadline,
            lastMile,
            rain,
          }}
          result={result}
          loading={analysisLoading}
          error={analysisError}
          onEdit={() => setPage('journey')}
        />
      )}

      <footer className="footer">
        <span>BETWEEN. © 2026</span>
        <span>{t.footer}</span>
      </footer>
    </main>
  )
}

export default App
