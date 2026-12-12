// Adapted from suitesmine-bot/components/MessageBubble.jsx.
export default function MessageBubble({ role, children }) {
  const parts = children.split(/(https?:\/\/[^\s]+|\*\*[^*\n]+\*\*)/g).filter(Boolean);
  return (
    <div className={`olivia-message olivia-message--${role}`}>
      <p>
        {parts.map((part, index) => {
          if (/^https?:\/\/\S+$/.test(part)) {
            return <a key={index} href={part} target="_blank" rel="noopener noreferrer">{part}</a>;
          }
          if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return <strong key={index}>{part.slice(2, -2)}</strong>;
          }
          return part;
        })}
      </p>
    </div>
  );
}
