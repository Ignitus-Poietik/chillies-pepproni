import React, { useState } from 'react';
import { askAssistant } from '../services/api';

export default function HelpWidget({ settings }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: '🌶️ Akwaaba! I am the Chilies & Pepperoni Assistant. How can I help you savor the heat today?'
    }
  ]);
  const [inputVal, setInputVal] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const quickQuestions = [
    'What are your opening hours?',
    'What are your top dishes?',
    'How spicy is the food?',
    'Where do you deliver in Accra?'
  ];

  const handleSend = async (msgText) => {
    const textToSend = msgText || inputVal;
    if (!textToSend.trim()) return;

    const userMessage = { sender: 'user', text: textToSend };
    setMessages((prev) => [...prev, userMessage]);
    if (!msgText) setInputVal('');
    setIsLoading(true);

    try {
      const res = await askAssistant(textToSend);
      setMessages((prev) => [...prev, { sender: 'bot', text: res.reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { sender: 'bot', text: 'Sorry, I had trouble answering. You can WhatsApp us anytime at ' + (settings?.whatsapp_number || '+233501234567') }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="help-widget-container">
      {isOpen && (
        <div className="help-chat-card">
          <div className="help-chat-header">
            <div className="help-bot-avatar">🌶️</div>
            <div className="help-header-texts">
              <span className="help-bot-name">Kitchen Assistant</span>
              <span className="help-bot-status">🟢 Online • Instant Answers</span>
            </div>
            <button
              type="button"
              className="help-close-btn"
              onClick={() => setIsOpen(false)}
            >
              ✕
            </button>
          </div>

          <div className="help-messages-scroll">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`chat-bubble ${m.sender === 'user' ? 'bubble-user' : 'bubble-bot'}`}
              >
                {m.text}
              </div>
            ))}
            {isLoading && (
              <div className="chat-bubble bubble-bot typing-indicator">
                <span>•</span><span>•</span><span>•</span>
              </div>
            )}
          </div>

          {/* Quick FAQ prompts */}
          <div className="quick-prompts-row">
            {quickQuestions.map((q, i) => (
              <button
                key={i}
                type="button"
                className="quick-prompt-pill"
                onClick={() => handleSend(q)}
              >
                {q}
              </button>
            ))}
          </div>

          <form
            className="help-input-form"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
          >
            <input
              type="text"
              placeholder="Ask about spices, delivery, menu..."
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
            />
            <button type="submit" disabled={isLoading || !inputVal.trim()}>
              ➤
            </button>
          </form>
        </div>
      )}

      {/* Floating launcher button */}
      <button
        type="button"
        className="help-floating-btn"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Open assistance chat"
      >
        <span className="floating-icon">💬</span>
        <span className="floating-label">Need Help?</span>
      </button>
    </div>
  );
}
