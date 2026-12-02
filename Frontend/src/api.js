// The browser only calls our Python backend. There is no API key here.
export async function apiRequest(path, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 70000);
  try {
    const response = await fetch(`/api${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
      signal: controller.signal,
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(
        typeof data.detail === 'string'
          ? data.detail
          : 'Please enter a message of 1–8,000 characters.',
      );
    }
    return data;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(
        'The request timed out. Check your connection and try again.',
      );
    }
    if (error instanceof TypeError || error instanceof SyntaxError) {
      throw new Error(
        'Cannot reach the server. Check that the backend is running.',
      );
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export const createConversation = () =>
  apiRequest('/conversations', { method: 'POST' });

export const sendMessage = (conversationId, content) =>
  apiRequest(`/conversations/${conversationId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
