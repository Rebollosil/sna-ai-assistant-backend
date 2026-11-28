const API_ENDPOINT = "/api/chat";
const FETCH_TIMEOUT_MS = 35000;

async function sendMessageToAssistant(userMessage) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(API_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: userMessage }),
      signal: controller.signal,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `Error HTTP ${response.status}`);
    }

    return data.reply;
  } catch (error) {
    if (error.name === "AbortError") {
      return "La consulta tardó más de lo esperado. Por favor intentá nuevamente.";
    }
    return "No pudimos procesar tu consulta en este momento. Intentá en unos instantes.";
  } finally {
    clearTimeout(timeoutId);
  }
}
