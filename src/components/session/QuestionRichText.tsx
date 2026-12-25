import { useState } from "react";

function QuestionImage({ url }: { url: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="block text-sm text-amber-200">Diagram unavailable</span>;
  return <img src={url} alt="Question diagram" loading="lazy" onError={() => setFailed(true)}
    className="my-2 max-h-64 max-w-full rounded bg-white object-contain p-2" />;
}

export default function QuestionRichText({ text }: { text: string }) {
  return <>{text.split(/(\[Image:\s*[^\]]+\])/gi).map((part, index) => {
    const match = part.match(/^\[Image:\s*(https?:\/\/[^\]]+)\]$/i);
    return match ? <QuestionImage key={index + match[1]} url={match[1].trim()} /> : <span key={index}>{part}</span>;
  })}</>;
}
