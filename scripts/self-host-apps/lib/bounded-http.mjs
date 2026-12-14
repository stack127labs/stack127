export async function readBoundedText(response, maxBytes) {
  const contentLength = Number(response.headers?.get?.("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    await response.body?.cancel?.().catch(() => {});
    throw new Error(`Response body (${contentLength} bytes) exceeded limit (${maxBytes} bytes)`);
  }
  if (!response.body || typeof response.body.getReader !== "function") {
    const text = await response.text();
    if (Buffer.byteLength(text, "utf8") > maxBytes) {
      throw new Error(`Response body exceeded limit (${maxBytes} bytes)`);
    }
    return text;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const buf = Buffer.from(value);
      total += buf.length;
      if (total > maxBytes) {
        throw new Error(`Response body exceeded limit (${maxBytes} bytes)`);
      }
      chunks.push(buf);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  return Buffer.concat(chunks).toString("utf8");
}

export async function readBoundedJson(response, maxBytes) {
  const text = await readBoundedText(response, maxBytes);
  return JSON.parse(text);
}
