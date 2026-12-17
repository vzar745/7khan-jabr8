import katex from "katex";
import "katex/dist/katex.min.css";

export function Tex({ source, display = false }: { source: string; display?: boolean }) {
  const html = katex.renderToString(source, {
    throwOnError: false,
    displayMode: display,
    strict: "ignore",
    trust: false,
  });
  if (display) {
    return (
      <div dir="ltr" className="tex-display overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />
    );
  }
  return (
    <span
      dir="ltr"
      className="tex-inline inline-block max-w-full overflow-x-auto align-middle"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

const TOKEN = /(\$\$[\s\S]+?\$\$|\$[^$\n]+\$)/g;

export function Rich({ text }: { text: string }) {
  const parts = text.split(TOKEN);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("$$") && part.endsWith("$$") && part.length > 4) {
          return <Tex key={i} display source={part.slice(2, -2).trim()} />;
        }
        if (part.startsWith("$") && part.endsWith("$") && part.length > 2) {
          return <Tex key={i} source={part.slice(1, -1).trim()} />;
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}
