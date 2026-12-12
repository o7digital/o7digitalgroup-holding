// Embedded website adaptation of suitesmine-bot/components/O7Widget.jsx at 140c1d1.
import { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, X } from 'lucide-react';
import { translate } from '../../data/catalogue';
import { pagePath } from '../../data/legal';
import { olivia, oliviaQuestions } from '../../data/olivia';
import MessageBubble from './MessageBubble';

const consentKey = 'oliviaConsent:o7digitalgroup:v36';

function requestClose() {
  window.parent.postMessage('olivia:close', window.location.origin);
}

export default function O7Widget({ lang }) {
  const t = translate(lang);
  const [messages, setMessages] = useState([{ role: 'assistant', content: t(olivia.welcome) }]);
  const [input, setInput] = useState('');
  const [hasConsent, setHasConsent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(false);
  const [availability, setAvailability] = useState('connecting');
  const log = useRef(null);
  const sending = useRef(false);

  useEffect(() => {
    try {
      setHasConsent(window.sessionStorage.getItem(consentKey) === 'accepted');
    } catch {}
    function onKeyDown(event) {
      if (event.key === 'Escape') requestClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    log.current.scrollTop = log.current.scrollHeight;
  }, [messages, isLoading]);

  useEffect(() => {
    const controller = new AbortController();
    async function checkAvailability() {
      try {
        const response = await fetch('/api/olivia/status/', {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(6500)]),
        });
        const available = response.ok && (await response.json()).available === true;
        if (!controller.signal.aborted) {
          setAvailability(available ? 'online' : 'offline');
          if (available) setError(false);
        }
      } catch {
        if (!controller.signal.aborted) setAvailability('offline');
      }
    }
    const markOffline = () => setAvailability('offline');
    const refresh = event => {
      if (event.origin === location.origin && event.source === window.parent && event.data === 'olivia:refresh') {
        checkAvailability();
      }
    };
    checkAvailability();
    window.addEventListener('message', refresh);
    window.addEventListener('online', checkAvailability);
    window.addEventListener('offline', markOffline);
    return () => {
      controller.abort();
      window.removeEventListener('message', refresh);
      window.removeEventListener('online', checkAvailability);
      window.removeEventListener('offline', markOffline);
    };
  }, []);

  function changeConsent(event) {
    const accepted = event.target.checked;
    setHasConsent(accepted);
    try {
      if (accepted) window.sessionStorage.setItem(consentKey, 'accepted');
      else window.sessionStorage.removeItem(consentKey);
    } catch {}
  }

  async function sendMessage(value) {
    const message = value.trim();
    if (!message || !hasConsent || sending.current) return;
    sending.current = true;
    setIsLoading(true);
    setError(false);
    setInput('');
    const nextMessages = [...messages, { role: 'user', content: message }];
    setMessages(nextMessages);

    try {
      const response = await fetch('/api/olivia/chat/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          language: lang,
          consent: true,
          history: messages.slice(-12).map(({ role, content }) => ({ role, content: content.slice(0, 1600) })),
        }),
        signal: AbortSignal.timeout(55_000),
      });
      const data = await response.json();
      if (!response.ok || typeof data.reply !== 'string' || !data.reply.trim()) {
        throw new Error('Missing Olivia reply');
      }
      setMessages([...nextMessages, { role: 'assistant', content: data.reply }]);
      setAvailability('online');
    } catch {
      setMessages(messages);
      setInput(message);
      setError(true);
    } finally {
      sending.current = false;
      setIsLoading(false);
    }
  }

  return (
    <section className="olivia-chat" aria-label={t(olivia.name)}>
      <header className="olivia-chat-header">
        <span className="olivia-chat-mark"><Sparkles size={20} aria-hidden="true" /></span>
        <div>
          <h1>{t(olivia.name)}</h1>
          <p className="olivia-chat-status" data-availability={availability}>
            <span aria-hidden="true" />{t(olivia[availability])}
          </p>
        </div>
        <button className="olivia-chat-close" type="button" aria-label={t(olivia.close)} onClick={requestClose}>
          <X size={22} aria-hidden="true" />
        </button>
      </header>
      <div className="olivia-chat-log" ref={log} role="log" aria-label={t(olivia.name)}>
        {messages.map(({ role, content }, index) => (
          <MessageBubble key={index} role={role}>{content}</MessageBubble>
        ))}
        {messages.length === 1 && (
          <div className="olivia-questions">
            {oliviaQuestions.map(([label, question]) => (
              <button key={label} type="button" disabled={!hasConsent || isLoading}
                onClick={() => sendMessage(t(question))}>{t(label)}</button>
            ))}
          </div>
        )}
        {isLoading && (
          <p className="olivia-typing" role="status">
            <span aria-hidden="true">•••</span>{t(olivia.loading)}
          </p>
        )}
      </div>
      <div className="olivia-chat-controls">
        <div className="olivia-consent">
          <label>
            <input type="checkbox" checked={hasConsent} onChange={changeConsent} />
            {t(olivia.consent)}
          </label>
          <a href={pagePath(lang, 'legal')} target="_blank" rel="noopener noreferrer">{t(olivia.privacy)}</a>
        </div>
        {error && <p className="olivia-error" role="alert">{t(olivia.error)}</p>}
        <form className="olivia-composer" onSubmit={event => { event.preventDefault(); sendMessage(input); }}>
          <input
            aria-label={t(olivia.placeholder)}
            placeholder={t(olivia.placeholder)}
            type="text"
            value={input}
            maxLength={1600}
            disabled={isLoading}
            onChange={event => setInput(event.target.value)}
          />
          <button type="submit" disabled={!hasConsent || isLoading || !input.trim()} aria-label={t(olivia.send)}>
            <Send size={19} aria-hidden="true" />
          </button>
        </form>
      </div>
    </section>
  );
}
