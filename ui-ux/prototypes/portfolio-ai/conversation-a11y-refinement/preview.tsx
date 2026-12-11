import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { AssistantReply } from "../../../../src/components/portfolio-ai/AssistantReply";
import { demoConversation } from "../../../../src/data/portfolio-ai-demo";

function Preview() {
  const [status, setStatus] = useState<"processing" | "success">("processing");
  const [waiting, setWaiting] = useState<"waiting" | "delayed">("waiting");
  const [mounted, setMounted] = useState(true);
  return (
    <>
      <header>
        <h1>Demonstração isolada de processamento</h1>
        <p>Protótipo sem backend. As ações abaixo mudam o estado manualmente; não há solicitação, prazo automático ou streaming.</p>
        <div className="preview-controls">
          <button onClick={() => { setStatus("processing"); setWaiting("waiting"); }}>Mostrar espera</button>
          <button onClick={() => { setStatus("processing"); setWaiting("delayed"); }}>Mostrar espera prolongada</button>
          <button onClick={() => setStatus("success")}>Mostrar resposta ilustrativa</button>
          <button onClick={() => document.documentElement.dataset.theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark"}>Alternar tema do protótipo</button>
          <button onClick={() => setMounted(!mounted)}>{mounted ? "Desmontar componente" : "Montar componente"}</button>
        </div>
      </header>
      <main data-module="portfolio-ai">
        <h2>Prévia do balão do assistente</h2>
        {mounted && (status === "success"
          ? <AssistantReply status="success" processingState={waiting} response={demoConversation.response} />
          : <AssistantReply status="processing" processingState={waiting} />)}
      </main>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<StrictMode><Preview /></StrictMode>);
