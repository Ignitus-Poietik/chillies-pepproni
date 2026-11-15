import { useState } from 'react';
import { FiMessageCircle, FiX, FiSend } from 'react-icons/fi';
import { askAssistant } from '../services/api';
import './HelpWidget.css';

const QUICK_TOPICS = [
  'Opening hours',
  'What is popular?',
  'How spicy is it?',
  'Where do you deliver?',
];

export default function HelpWidget({ settings }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: 'Hi. Ask about the menu, how hot things are, delivery areas or opening hours. For anything else, call or WhatsApp us.',
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleSendMessage = async (presetTopic) => {
    const query = (presetTopic || inputText).trim();
    if (!query) return;

    setMessages((prev) => [...prev, { sender: 'user', text: query }]);
    if (!presetTopic) setInputText('');
    setIsSending(true);

    try {
      const data = await askAssistant(query);
      setMessages((prev) => [...prev, { sender: 'bot', text: data.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: `For direct assistance, please call or WhatsApp our kitchen desk at ${
            settings?.phone_number || '+233 50 123 4567'
          }.`,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="help-widget">
      {isOpen && (
        <div className="help-widget-panel" role="dialog" aria-label="Kitchen inquiry assistant">
          <div className="help-widget-header">
            <div className="help-widget-header-info">
              <div>
                <span className="help-widget-header-title">Ask us</span>
                <span className="help-widget-header-sub">Usually quick replies</span>
              </div>
            </div>
            <button
              type="button"
              className="help-widget-close"
              onClick={() => setIsOpen(false)}
              aria-label="Close kitchen assistant"
            >
              <FiX aria-hidden="true" />
            </button>
          </div>

          <div className="help-widget-messages">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`help-message ${msg.sender === 'user' ? 'is-user' : 'is-bot'}`}
              >
                {msg.text}
              </div>
            ))}
            {isSending && (
              <div className="help-message is-bot">One sec...</div>
            )}
          </div>

          <div className="help-widget-topics">
            {QUICK_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                className="help-topic-btn"
                onClick={() => handleSendMessage(topic)}
              >
                {topic}
              </button>
            ))}
          </div>

          <form
            className="help-widget-form"
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
          >
            <input
              type="text"
              className="help-widget-input"
              placeholder="Ask a question..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />
            <button
              type="submit"
              className="help-widget-send"
              disabled={isSending || !inputText.trim()}
              aria-label="Send question"
            >
              <FiSend aria-hidden="true" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        className="help-widget-trigger"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <FiMessageCircle aria-hidden="true" />
        <span>Questions?</span>
      </button>
    </div>
  );
}
