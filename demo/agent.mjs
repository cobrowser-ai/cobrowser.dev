// The agent of the recording: a real MCP client with a fixed script, so that
// each recording tells the same story.
export async function connectAgent(url, token) {
  const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
  let id = 0;
  async function send(message) {
    const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify({ jsonrpc: '2.0', ...message }) });
    if (res.headers.get('mcp-session-id')) headers['mcp-session-id'] = res.headers.get('mcp-session-id');
    const body = await res.text();
    if (!res.ok) throw new Error(`${res.status} ${body}`);
    const data = body.split('\n').filter((l) => l.startsWith('data: ')).map((l) => JSON.parse(l.slice(6))).findLast((m) => m.id === message.id);
    return (data ?? (body && !body.includes('data:') ? JSON.parse(body) : {})).result;
  }
  await send({ id: ++id, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'my-agent', version: '1' } } });
  await send({ method: 'notifications/initialized' });
  return async (name, args = {}) => {
    const result = await send({ id: ++id, method: 'tools/call', params: { name, arguments: args } });
    const text = result?.content?.map((c) => c.text ?? '').join('\n') ?? '';
    return { error: !!result?.isError, text };
  };
}
